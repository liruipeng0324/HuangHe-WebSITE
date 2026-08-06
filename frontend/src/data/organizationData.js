export const organizationData = {
  id: 'chairman',
  name: '董事长',
  children: [
    {
      id: 'general-manager',
      name: '总经理',
      children: [
        {
          id: 'chief-engineer',
          name: '总工程师',
          children: [
            {
              id: 'sales-director',
              name: '销售总监',
              children: [
                { id: 'marketing', name: '营销部' },
                { id: 'supply', name: '供应部' },
              ],
            },
            {
              id: 'production-minister',
              name: '生产部长',
              children: [
                { id: 'conductor-workshop', name: '导体车间' },
                { id: 'cable-workshop', name: '电缆车间' },
              ],
            },
            {
              id: 'quality-minister',
              name: '技质部长',
              children: [
                { id: 'technology', name: '技术部' },
                { id: 'quality-inspection', name: '质检部' },
              ],
            },
            {
              id: 'equipment-minister',
              name: '设备部长',
              children: [
                { id: 'equipment', name: '设备部' },
              ],
            },
            {
              id: 'finance-director',
              name: '财务总监',
              children: [
                { id: 'finance', name: '财务部' },
              ],
            },
          ],
        },
        { id: 'logistics', name: '后勤部', direct: true },
        { id: 'factory-office', name: '厂办', direct: true },
      ],
    },
  ],
}

export default organizationData
