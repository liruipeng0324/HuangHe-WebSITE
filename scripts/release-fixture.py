"""Prepare and validate the public fixture used by the cloud release.

This module deliberately works on JSON and Django model metadata only.  It never
opens a database connection while sanitising or statically validating a fixture.
"""

from __future__ import annotations

import argparse
import copy
import json
import os
import re
import sys
import tempfile
from collections import Counter, defaultdict
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path
from typing import Any, Iterable


PLACEHOLDER_USERNAME = "deployment_history"
EXCLUDED_MODELS = {
    "auth.group",
    "auth.permission",
    "admin.logentry",
    "contenttypes.contenttype",
    "sessions.session",
}
ALLOWED_MODEL_PREFIXES = ("core.",)
SENSITIVE_KEY_PATTERN = re.compile(
    r"(?i)(?:api[_ -]?key|secret[_ -]?key|access[_ -]?token|refresh[_ -]?token|cookie|authorization)"
)
PASSWORD_HASH_PATTERN = re.compile(
    r"(?i)(?:pbkdf2_sha256|argon2|bcrypt|scrypt|md5|sha1)\$"
)
LOCAL_PATH_PATTERN = re.compile(r"(?i)(?<![a-z0-9])(?:[a-z]:[\\/]|\\\\[^\\/]+[\\/])")
USER_DIRECTORY_PATTERN = re.compile(r"(?i)(?:^|[\\/])users[\\/][^\\/]+[\\/]")
LOCAL_ADDRESS_PATTERN = re.compile(r"(?i)(?:localhost|127\.0\.0\.1|0\.0\.0\.0)")
CONNECTION_STRING_PATTERN = re.compile(
    r"(?i)(?:mysql(?:\+\w+)?://|postgres(?:ql)?://|sqlite:///|\b(?:mysql|postgres)\b[^\n]{0,80}@)"
)


def configure_django(project_root: Path) -> None:
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
    # Static validation must not depend on or touch any MySQL database.
    os.environ["DJANGO_DB_ENGINE"] = "sqlite"
    sys.path.insert(0, str(project_root))
    import django

    django.setup()


def load_fixture(path: Path) -> list[dict[str, Any]]:
    try:
        with path.open("r", encoding="utf-8") as handle:
            data = json.load(handle)
    except (OSError, json.JSONDecodeError) as exc:
        raise SystemExit(f"fixture could not be read as UTF-8 JSON: {path}") from exc
    if not isinstance(data, list) or any(not isinstance(item, dict) for item in data):
        raise SystemExit("fixture must contain a JSON list of objects")
    return data


def model_label(item: dict[str, Any]) -> str:
    label = item.get("model")
    if not isinstance(label, str) or not label:
        raise SystemExit("fixture contains a record without a model label")
    return label.lower()


def fields_for(item: dict[str, Any]) -> dict[str, Any]:
    fields = item.get("fields")
    if not isinstance(fields, dict):
        raise SystemExit(f"fixture record {model_label(item)} has invalid fields")
    return fields


def normalise(value: Any) -> Any:
    if isinstance(value, Decimal):
        return ("decimal", str(value))
    if isinstance(value, datetime):
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        return ("datetime", value.astimezone(timezone.utc).isoformat())
    if isinstance(value, dict):
        return tuple(sorted((str(key), normalise(item)) for key, item in value.items()))
    if isinstance(value, (list, tuple)):
        return tuple(normalise(item) for item in value)
    return value


def fixture_pk(item: dict[str, Any], label: str) -> Any:
    if "pk" not in item:
        raise SystemExit(f"fixture object has no primary key: {label}")
    return item["pk"]


def model_for_label(label: str):
    from django.apps import apps

    try:
        app_label, model_name = label.split(".", 1)
        return apps.get_model(app_label, model_name)
    except (ValueError, LookupError) as exc:
        raise SystemExit(f"fixture references an unknown model: {label}") from exc


def validate_model_allowlist(records: list[dict[str, Any]]) -> Counter[str]:
    counts = Counter(model_label(item) for item in records)
    found_excluded = sorted(EXCLUDED_MODELS.intersection(counts))
    if found_excluded:
        raise SystemExit("fixture contains excluded models: " + ", ".join(found_excluded))
    outside_allowlist = sorted(
        label
        for label in counts
        if label not in {"auth.user"} and not label.startswith(ALLOWED_MODEL_PREFIXES)
    )
    if outside_allowlist:
        raise SystemExit(
            "fixture contains models outside the whitelist: " + ", ".join(outside_allowlist)
        )
    if counts.get("auth.user", 0) != 1:
        raise SystemExit(
            "fixture must contain exactly one auth.user placeholder; found "
            + str(counts.get("auth.user", 0))
        )
    return counts


def validate_unique_primary_keys(records: list[dict[str, Any]]) -> dict[str, dict[Any, dict[str, Any]]]:
    by_label: dict[str, dict[Any, dict[str, Any]]] = defaultdict(dict)
    for item in records:
        label = model_label(item)
        pk = fixture_pk(item, label)
        if pk in by_label[label]:
            raise SystemExit(f"duplicate fixture primary key: {label} pk={pk}")
        by_label[label][pk] = item
    return dict(by_label)


def field_fixture_value(model, field, raw_value: Any) -> Any:
    if field.is_relation:
        if isinstance(raw_value, list):
            if len(raw_value) != 1:
                raise SystemExit(
                    f"fixture relation value must be a scalar for {model._meta.label_lower}.{field.name}"
                )
            raw_value = raw_value[0]
        return normalise(field.target_field.to_python(raw_value))
    return normalise(field.to_python(raw_value))


def validate_unique_constraints(records: list[dict[str, Any]]) -> int:
    by_label: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for item in records:
        by_label[model_label(item)].append(item)

    checked = 0
    for label, rows in by_label.items():
        model = model_for_label(label)
        specs: list[tuple[str, ...]] = []
        specs.extend(
            (field.name,)
            for field in model._meta.fields
            if field.unique and not field.primary_key
        )
        specs.extend(
            tuple(constraint.fields)
            for constraint in model._meta.total_unique_constraints
        )
        specs.extend(tuple(fields) for fields in model._meta.unique_together)
        seen_specs: set[tuple[str, ...]] = set()
        for spec in specs:
            if spec in seen_specs:
                continue
            seen_specs.add(spec)
            seen: set[Any] = set()
            for item in rows:
                fields = fields_for(item)
                if any(name not in fields for name in spec):
                    continue
                key = tuple(
                    field_fixture_value(model, model._meta.get_field(name), fields[name])
                    for name in spec
                )
                if any(value is None for value in key):
                    continue
                if key in seen:
                    raise SystemExit(
                        "duplicate fixture unique identity for "
                        + label
                        + ": fields="
                        + ",".join(spec)
                    )
                seen.add(key)
                checked += 1
    return checked


def validate_foreign_keys(
    records: list[dict[str, Any]], by_label: dict[str, dict[Any, dict[str, Any]]]
) -> int:
    checked = 0
    for item in records:
        label = model_label(item)
        model = model_for_label(label)
        fields = fields_for(item)
        for field in model._meta.fields:
            if not field.is_relation:
                continue
            raw_value = fields.get(field.name)
            if raw_value is None:
                if not field.null:
                    raise SystemExit(f"non-null foreign key is empty: {label}.{field.name}")
                continue
            if isinstance(raw_value, list):
                raise SystemExit(
                    f"foreign key must use an explicit primary key: {label}.{field.name}"
                )
            target_label = field.remote_field.model._meta.label_lower
            target_pk = field.target_field.to_python(raw_value)
            if target_pk not in by_label.get(target_label, {}):
                raise SystemExit(
                    f"fixture foreign key is missing: {label}.{field.name} -> "
                    f"{target_label} pk={target_pk}"
                )
            checked += 1

        for field in model._meta.many_to_many:
            values = fields.get(field.name, [])
            if not isinstance(values, list):
                raise SystemExit(f"many-to-many field is not a list: {label}.{field.name}")
            target_label = field.remote_field.model._meta.label_lower
            for raw_value in values:
                target_pk = field.target_field.to_python(raw_value)
                if target_pk not in by_label.get(target_label, {}):
                    raise SystemExit(
                        f"fixture many-to-many reference is missing: {label}.{field.name} -> "
                        f"{target_label} pk={target_pk}"
                    )
                checked += 1
    return checked


def iter_strings(value: Any) -> Iterable[str]:
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for key, item in value.items():
            yield str(key)
            yield from iter_strings(item)
    elif isinstance(value, (list, tuple)):
        for item in value:
            yield from iter_strings(item)


def validate_sensitive_content(records: list[dict[str, Any]]) -> int:
    scan_records = copy.deepcopy(records)
    for item in scan_records:
        if model_label(item) == "auth.user":
            fields = fields_for(item)
            fields["password"] = "<unusable-password>"

    serialised = json.dumps(scan_records, ensure_ascii=False, separators=(",", ":"))
    if LOCAL_PATH_PATTERN.search(serialised) or USER_DIRECTORY_PATTERN.search(serialised):
        raise SystemExit("fixture contains a local absolute path or user directory")
    if LOCAL_ADDRESS_PATTERN.search(serialised):
        raise SystemExit("fixture contains a localhost development address")
    if CONNECTION_STRING_PATTERN.search(serialised):
        raise SystemExit("fixture contains a database connection string")
    if PASSWORD_HASH_PATTERN.search(serialised):
        raise SystemExit("fixture contains a password hash")

    credential_keys = 0
    for item in records:
        label = model_label(item)
        for key in fields_for(item):
            if key == "password" and label == "auth.user":
                continue
            if SENSITIVE_KEY_PATTERN.search(str(key)):
                raise SystemExit(f"fixture contains a credential-like field: {label}.{key}")
            credential_keys += 1
    return credential_keys


def validate_media_files(
    records: list[dict[str, Any]], media_root: Path | None
) -> int:
    if media_root is not None:
        media_root = media_root.resolve()
    checked = 0
    from django.db import models

    for item in records:
        label = model_label(item)
        model = model_for_label(label)
        fields = fields_for(item)
        for field in model._meta.fields:
            if not isinstance(field, models.FileField):
                continue
            raw_value = fields.get(field.name, "")
            if raw_value in (None, ""):
                continue
            if media_root is None:
                raise SystemExit(
                    f"media root is required for non-empty field: {label}.{field.name}"
                )
            if not isinstance(raw_value, str) or Path(raw_value).is_absolute():
                raise SystemExit(f"media field is not a relative path: {label}.{field.name}")
            candidate = (media_root / raw_value.replace("/", os.sep)).resolve()
            try:
                candidate.relative_to(media_root)
            except ValueError as exc:
                raise SystemExit(f"media field escapes MEDIA_ROOT: {label}.{field.name}") from exc
            if not candidate.is_file():
                raise SystemExit(
                    f"media file is missing: {label}.{field.name} (referenced file not reported)"
                )
            checked += 1
    return checked


def validate_placeholder(records: list[dict[str, Any]]) -> None:
    users = [item for item in records if model_label(item) == "auth.user"]
    user = users[0]
    if user.get("pk") != 1:
        raise SystemExit("auth.user placeholder must use PK=1")
    fields = fields_for(user)
    if fields.get("username") != PLACEHOLDER_USERNAME:
        raise SystemExit("auth.user must use the generic deployment_history username")
    password = fields.get("password")
    if not isinstance(password, str) or not password.startswith("!"):
        raise SystemExit("auth.user password must be Django-unusable")
    from django.contrib.auth.hashers import is_password_usable

    if is_password_usable(password):
        raise SystemExit("auth.user password must be unusable")
    for name in ("email", "first_name", "last_name"):
        if fields.get(name) != "":
            raise SystemExit(f"auth.user {name} must be blank")
    for name in ("is_active", "is_staff", "is_superuser"):
        if fields.get(name) is not False:
            raise SystemExit(f"auth.user {name} must be false")
    for name in ("groups", "user_permissions"):
        if fields.get(name) != []:
            raise SystemExit(f"auth.user {name} must be empty")

    logs = [item for item in records if model_label(item) == "core.cmschangelog"]
    if len(logs) != 16:
        raise SystemExit(f"fixture must contain 16 core.cmschangelog records; found {len(logs)}")
    for item in logs:
        operator = fields_for(item).get("operator")
        if operator is not None and operator != 1:
            raise SystemExit("core.cmschangelog.operator must reference auth.user PK=1")


def validate_records(
    records: list[dict[str, Any]], project_root: Path, media_root: Path | None
) -> Counter[str]:
    counts = validate_model_allowlist(records)
    by_label = validate_unique_primary_keys(records)
    configure_django(project_root)
    validate_placeholder(records)
    unique_values = validate_unique_constraints(records)
    foreign_keys = validate_foreign_keys(records, by_label)
    media_files = validate_media_files(records, media_root)
    sensitive_keys = validate_sensitive_content(records)
    print("fixture_validation=ok")
    print("fixture_objects=" + str(len(records)))
    print("fixture_models=" + json.dumps(dict(sorted(counts.items())), ensure_ascii=False, sort_keys=True))
    print("auth_user_count=1")
    print("auth_user_pk=1")
    print("auth_user_username=deployment_history")
    print("auth_user_password_state=UNUSABLE")
    print("auth_user_active=False")
    print("auth_user_staff=False")
    print("auth_user_superuser=False")
    print("auth_user_groups=0")
    print("auth_user_permissions=0")
    print("cms_changelog_rows=" + str(counts.get("core.cmschangelog", 0)))
    print("fixture_unique_values_checked=" + str(unique_values))
    print("fixture_foreign_keys_checked=" + str(foreign_keys))
    print("media_files_checked=" + str(media_files))
    print("sensitive_credential_fields_checked=" + str(sensitive_keys))
    return counts


def unusable_password() -> str:
    from django.contrib.auth import get_user_model

    user = get_user_model()(username=PLACEHOLDER_USERNAME)
    user.set_unusable_password()
    return user.password


def sanitise_records(records: list[dict[str, Any]], project_root: Path, media_root: Path | None) -> list[dict[str, Any]]:
    source_users = [item for item in records if model_label(item) == "auth.user"]
    if len(source_users) != 1:
        raise SystemExit("SQLite whitelist export must contain exactly one source auth.user")
    source_user = source_users[0]
    source_fields = fields_for(source_user)
    source_identity = {source_fields.get("username"), source_user.get("pk"), 1, "1"}
    source_identity.discard(None)
    source_private_values = {
        value
        for value in (
            source_fields.get("username"),
            source_fields.get("email"),
            source_fields.get("first_name"),
            source_fields.get("last_name"),
        )
        if isinstance(value, str) and value
    }

    result = copy.deepcopy(records)
    configure_django(project_root)
    placeholder_password = unusable_password()
    for item in result:
        label = model_label(item)
        fields = fields_for(item)
        if label == "auth.user":
            item["pk"] = 1
            fields.update(
                {
                    "username": PLACEHOLDER_USERNAME,
                    "password": placeholder_password,
                    "last_login": None,
                    "first_name": "",
                    "last_name": "",
                    "email": "",
                    "is_staff": False,
                    "is_active": False,
                    "is_superuser": False,
                    "groups": [],
                    "user_permissions": [],
                    "date_joined": "2000-01-01T00:00:00Z",
                }
            )
        elif label == "core.cmschangelog":
            operator = fields.get("operator")
            if operator is None:
                continue
            operator_key = operator[0] if isinstance(operator, list) and len(operator) == 1 else operator
            if operator_key not in source_identity:
                raise SystemExit("core.cmschangelog contains an operator outside the exported auth.user")
            fields["operator"] = 1

    # The source user identity must not survive anywhere else in the public data.
    serialised = json.dumps(result, ensure_ascii=False, separators=(",", ":"))
    for value in source_private_values:
        if value != PLACEHOLDER_USERNAME and value in serialised:
            raise SystemExit("local auth.user identity leaked into the release fixture")

    validate_records(result, project_root, media_root)
    return result


def write_fixture(path: Path, records: list[dict[str, Any]]) -> None:
    if path.exists():
        raise SystemExit(f"refusing to overwrite fixture: {path}")
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, temporary_name = tempfile.mkstemp(
        prefix=path.name + ".", suffix=".tmp", dir=str(path.parent)
    )
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as handle:
            json.dump(records, handle, ensure_ascii=False, indent=2)
            handle.write("\n")
        if path.exists():
            raise SystemExit(f"refusing to overwrite fixture: {path}")
        os.replace(temporary_name, path)
    finally:
        temporary_path = Path(temporary_name)
        if temporary_path.exists():
            temporary_path.unlink()


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("sanitize", "validate"))
    parser.add_argument("fixture", type=Path)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--project-root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--media-root", type=Path)
    args = parser.parse_args()

    project_root = args.project_root.resolve()
    fixture = args.fixture.resolve()
    media_root = args.media_root.resolve() if args.media_root else None
    if args.mode == "validate":
        validate_records(load_fixture(fixture), project_root, media_root)
        return 0
    if args.output is None:
        raise SystemExit("sanitize mode requires --output")
    output = args.output.resolve()
    records = sanitise_records(load_fixture(fixture), project_root, media_root)
    write_fixture(output, records)
    print("release_fixture_written=" + str(output))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
