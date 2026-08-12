<script setup>
import productionCapacityData from '../data/productionCapacityData.js'
</script>

<template>
  <div class="production-capacity">
    <header class="production-capacity-heading" data-about-reveal>
      <div>
        <span class="kicker">MANUFACTURING CAPACITY</span>
        <h2>生产能力</h2>
      </div>
      <p>围绕电力电缆、控制电缆与导线产品，形成稳定的制造与交付能力。</p>
    </header>

    <div class="production-capacity-table-wrap" data-about-reveal>
      <table class="production-capacity-table">
        <caption class="sr-only">黄鹤线缆主要产品年产量和年产能</caption>
        <thead>
          <tr>
            <th scope="col">序号</th>
            <th scope="col">产品名称</th>
            <th scope="col">年生产量</th>
            <th scope="col">年产能<br>万元</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in productionCapacityData" :key="item.id">
            <td>{{ item.id }}</td>
            <th scope="row">{{ item.product }}</th>
            <td>{{ item.annualOutput }}</td>
            <td>{{ item.annualCapacity }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <p class="production-capacity-note" data-about-reveal>
      产能数据以产品类别、年生产量和年产能为口径，具体交付安排根据项目需求与生产计划协同确认。
    </p>
  </div>
</template>

<style scoped>
.production-capacity {
  width: min(100%, 1280px);
  margin: 0 auto;
  color: #10324f;
}

.production-capacity-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 32px;
  margin-bottom: 28px;
}

.production-capacity-heading h2 {
  margin: 7px 0 0;
  color: #10324f;
  font-size: clamp(2rem, 4vw, 3.4rem);
  letter-spacing: -.045em;
  line-height: 1.05;
}

.production-capacity-heading p {
  max-width: 420px;
  margin: 0 0 5px;
  color: #5c7890;
  font-size: 14px;
  line-height: 1.7;
  text-align: right;
}

.production-capacity-table-wrap {
  overflow-x: auto;
  border: 1px solid rgba(22, 135, 217, .24);
  background: rgba(255, 255, 255, .9);
  box-shadow: 0 12px 30px rgba(16, 50, 79, .06);
  scrollbar-width: none;
}

.production-capacity-table-wrap::-webkit-scrollbar {
  display: none;
}

.production-capacity-table {
  width: 100%;
  min-width: 760px;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 15px;
}

.production-capacity-table th,
.production-capacity-table td {
  border-right: 1px solid rgba(22, 135, 217, .18);
  border-bottom: 1px solid rgba(22, 135, 217, .18);
  padding: 12px 18px;
  text-align: center;
  vertical-align: middle;
}

.production-capacity-table th:last-child,
.production-capacity-table td:last-child {
  border-right: 0;
}

.production-capacity-table thead th {
  height: 58px;
  color: #fff;
  background: linear-gradient(135deg, #0c6fb8, #1687d9);
  font-size: 15px;
  font-weight: 700;
}

.production-capacity-table thead th:nth-child(1) { width: 9%; }
.production-capacity-table thead th:nth-child(2) { width: 48%; }
.production-capacity-table thead th:nth-child(3) { width: 20%; }
.production-capacity-table thead th:nth-child(4) { width: 23%; }

.production-capacity-table tbody tr {
  background: #fff;
  transition: background-color 160ms ease;
}

.production-capacity-table tbody tr:nth-child(even) {
  background: #f6fbff;
}

.production-capacity-table tbody tr:hover {
  background: #e8f5ff;
}

.production-capacity-table tbody td:first-child {
  color: #1687d9;
  font: 700 13px/1 'DM Mono', monospace;
}

.production-capacity-table tbody th {
  color: #254d69;
  font-weight: 600;
  text-align: left;
}

.production-capacity-table tbody td:not(:first-child) {
  color: #42647c;
}

.production-capacity-note {
  margin: 14px 0 0;
  color: #7890a2;
  font-size: 12px;
  line-height: 1.6;
}

@media (max-width: 900px) {
  .production-capacity-heading {
    align-items: start;
    flex-direction: column;
    gap: 12px;
  }

  .production-capacity-heading p {
    max-width: 520px;
    text-align: left;
  }

  .production-capacity-table-wrap {
    overflow: visible;
    overflow-x: visible;
    border: 0;
    background: transparent;
    box-shadow: none;
  }

  .production-capacity-table {
    width: 100%;
    min-width: 0;
    table-layout: fixed;
    font-size: 14px;
  }

  .production-capacity-table caption.sr-only {
    display: block;
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }

  .production-capacity-table thead {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    border: 0;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }

  .production-capacity-table tbody {
    display: grid;
    gap: 10px;
  }

  .production-capacity-table tbody tr {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    grid-template-areas:
      'number product product product'
      'output output capacity capacity';
    gap: 9px 12px;
    padding: 12px;
    border: 1px solid rgba(22, 135, 217, .18);
    border-radius: 4px;
    background: #fff;
    box-shadow: none;
  }

  .production-capacity-table tbody tr:nth-child(even),
  .production-capacity-table tbody tr:hover {
    background: #fff;
  }

  .production-capacity-table tbody th,
  .production-capacity-table tbody td {
    border: 0;
    padding: 0;
    text-align: left;
    vertical-align: top;
  }

  .production-capacity-table tbody td:nth-child(1) {
    grid-area: number;
    align-self: baseline;
    color: #1687d9;
    font-size: 12px;
    white-space: nowrap;
  }

  .production-capacity-table tbody th:nth-child(2) {
    grid-area: product;
    min-width: 0;
    color: #254d69;
    font-size: 14px;
    line-height: 1.45;
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .production-capacity-table tbody td:nth-child(3),
  .production-capacity-table tbody td:nth-child(4) {
    display: grid;
    gap: 3px;
    min-width: 0;
    color: #42647c;
    font-size: 13px;
    line-height: 1.35;
    white-space: nowrap;
    overflow-wrap: normal;
    word-break: keep-all;
  }

  .production-capacity-table tbody td:nth-child(3) {
    grid-area: output;
  }

  .production-capacity-table tbody td:nth-child(4) {
    grid-area: capacity;
  }

  .production-capacity-table tbody td:nth-child(3)::before {
    content: '年生产量';
  }

  .production-capacity-table tbody td:nth-child(4)::before {
    content: '年产能（万元）';
  }

  .production-capacity-table tbody td:nth-child(3)::before,
  .production-capacity-table tbody td:nth-child(4)::before {
    color: #7890a2;
    font-size: 11px;
    font-weight: 500;
  }
}

@media (max-width: 760px) {
  .production-capacity-table {
    min-width: 0;
  }
}

@media (max-width: 900px) {
  .production-capacity-table-wrap {
    overflow: visible;
    border: 1px solid rgba(22, 135, 217, .24);
    background: rgba(255, 255, 255, .9);
    box-shadow: 0 8px 20px rgba(16, 50, 79, .05);
  }

  .production-capacity-table {
    width: 100%;
    min-width: 0;
    font-size: 14px;
  }

  .production-capacity-table thead th {
    height: 60px;
    padding: 10px 8px;
    line-height: 1.35;
  }

  .production-capacity-table thead {
    position: static;
    width: auto;
    height: auto;
    margin: 0;
    overflow: visible;
    clip: auto;
    white-space: normal;
  }

  .production-capacity-table tbody {
    display: table-row-group;
  }

  .production-capacity-table tbody tr {
    display: table-row;
    padding: 0;
    border: 0;
    border-radius: 0;
  }

  .production-capacity-table tbody th,
  .production-capacity-table tbody td {
    display: table-cell;
    padding: 11px 8px;
    border: 1px solid rgba(22, 135, 217, .18);
    text-align: left;
    line-height: 1.5;
  }

  .production-capacity-table tbody td:nth-child(3),
  .production-capacity-table tbody td:nth-child(4) {
    display: table-cell;
    white-space: nowrap;
  }

  .production-capacity-table tbody td:nth-child(3)::before,
  .production-capacity-table tbody td:nth-child(4)::before {
    content: none;
  }

  .production-capacity-note {
    margin-top: 18px;
    font-size: 13px;
    line-height: 1.8;
    overflow-wrap: anywhere;
    white-space: normal;
  }
}
</style>
