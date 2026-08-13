# Backend Optimization Task 2 Fix Report

## RED

`core.tests_api_security.CmsRelationAdminSecurityTests` failed for
`CompanyProfile`: a non-superuser received `has_add_permission=True`.

## GREEN

未在本轮复验。用户确认修复代码已落盘，并要求立即停止额外检查。

## Fix

`CompanyProfileAdmin` 不再继承 `InlineManagedAdminMixin`；关联模型 Admin
继续隐藏菜单并对非超级管理员只读，inline 仍按父模型权限判断。

## Scope

仅涉及 `core/admin.py` 与本报告；未改模型、迁移、API、前端或 Git。
