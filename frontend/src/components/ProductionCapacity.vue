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
}

@media (max-width: 760px) {
  .production-capacity-table {
    min-width: 760px;
  }
}
</style>
