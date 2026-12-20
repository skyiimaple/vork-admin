// GeoIP uses ISO country/subdivision codes and Latin city names. Keep the stored
// source unchanged; this formatter is shared by the region ranking and visitors.
const provinces: Record<string, string> = {
  BJ: '北京',
  TJ: '天津',
  HE: '河北',
  SX: '山西',
  NM: '内蒙古',
  LN: '辽宁',
  JL: '吉林',
  HL: '黑龙江',
  SH: '上海',
  JS: '江苏',
  ZJ: '浙江',
  AH: '安徽',
  FJ: '福建',
  JX: '江西',
  SD: '山东',
  HA: '河南',
  HB: '湖北',
  HN: '湖南',
  GD: '广东',
  GX: '广西',
  HI: '海南',
  CQ: '重庆',
  SC: '四川',
  GZ: '贵州',
  YN: '云南',
  XZ: '西藏',
  SN: '陕西',
  GS: '甘肃',
  QH: '青海',
  NX: '宁夏',
  XJ: '新疆',
  HK: '香港',
  MO: '澳门',
  TW: '台湾',
}
const cities: Record<string, string> = {
  beijing: '北京',
  tianjin: '天津',
  shanghai: '上海',
  chongqing: '重庆',
  guangzhou: '广州',
  shenzhen: '深圳',
  dongguan: '东莞',
  foshan: '佛山',
  zhuhai: '珠海',
  huizhou: '惠州',
  zhongshan: '中山',
  jiangmen: '江门',
  zhaoqing: '肇庆',
  shantou: '汕头',
  zhanjiang: '湛江',
  maoming: '茂名',
  shaoguan: '韶关',
  qingyuan: '清远',
  heyuan: '河源',
  meizhou: '梅州',
  shanwei: '汕尾',
  yangjiang: '阳江',
  chaozhou: '潮州',
  jieyang: '揭阳',
  yunfu: '云浮',
  hangzhou: '杭州',
  ningbo: '宁波',
  wenzhou: '温州',
  jiaxing: '嘉兴',
  shaoxing: '绍兴',
  huzhou: '湖州',
  jinhua: '金华',
  zhoushan: '舟山',
  quzhou: '衢州',
  lishui: '丽水',
  nanjing: '南京',
  suzhou: '苏州',
  wuxi: '无锡',
  changzhou: '常州',
  nantong: '南通',
  xuzhou: '徐州',
  yangzhou: '扬州',
  zhenjiang: '镇江',
  yancheng: '盐城',
  huaian: '淮安',
  lianyungang: '连云港',
  suqian: '宿迁',
  hefei: '合肥',
  wuhu: '芜湖',
  fuzhou: '福州',
  xiamen: '厦门',
  quanzhou: '泉州',
  zhangzhou: '漳州',
  putian: '莆田',
  jinan: '济南',
  qingdao: '青岛',
  yantai: '烟台',
  weifang: '潍坊',
  zibo: '淄博',
  weihai: '威海',
  jining: '济宁',
  linyi: '临沂',
  zhengzhou: '郑州',
  luoyang: '洛阳',
  wuhan: '武汉',
  yichang: '宜昌',
  xiangyang: '襄阳',
  changsha: '长沙',
  zhuzhou: '株洲',
  xiangtan: '湘潭',
  chengdu: '成都',
  mianyang: '绵阳',
  deyang: '德阳',
  xian: '西安',
  xianyang: '咸阳',
  baoji: '宝鸡',
  kunming: '昆明',
  dali: '大理',
  guiyang: '贵阳',
  nanning: '南宁',
  guilin: '桂林',
  liuzhou: '柳州',
  haikou: '海口',
  sanya: '三亚',
  shenyang: '沈阳',
  dalian: '大连',
  changchun: '长春',
  jilin: '吉林',
  harbin: '哈尔滨',
  shijiazhuang: '石家庄',
  tangshan: '唐山',
  baoding: '保定',
  langfang: '廊坊',
  taiyuan: '太原',
  datong: '大同',
  nanchang: '南昌',
  ganzhou: '赣州',
  jiujiang: '九江',
  hohhot: '呼和浩特',
  baotou: '包头',
  lanzhou: '兰州',
  xining: '西宁',
  yinchuan: '银川',
  urumqi: '乌鲁木齐',
  lhasa: '拉萨',
  hongkong: '香港',
  macau: '澳门',
  macao: '澳门',
  taipei: '台北',
  kaohsiung: '高雄',
  taichung: '台中',
  tainan: '台南',
}
const countryNames = new Intl.DisplayNames(['zh-CN'], { type: 'region', fallback: 'none' })
const cityOverrides: Record<string, Record<string, string>> = {
  AH: { suzhou: '宿州' },
  JX: { fuzhou: '抚州' },
  JS: { taizhou: '泰州' },
  ZJ: { taizhou: '台州' },
}
const han = /\p{Script=Han}/u
function chineseOrUnknown(value: string, fallback: string) {
  return han.test(value) ? value : fallback
}
export function formatRegion(value: {
  country: string | null
  region: string | null
  city: string | null
}) {
  const code = value.country?.trim().toUpperCase() || ''
  let country = ''
  if (code) {
    try {
      country = /^[A-Z]{2}$/.test(code)
        ? countryNames.of(code) || '未知国家'
        : chineseOrUnknown(code, '未知国家')
    } catch {
      country = '未知国家'
    }
  }
  const rawRegion = value.region?.trim() || ''
  const rawCity = value.city?.trim() || ''
  const region = rawRegion
    ? (code === 'CN' ? provinces[rawRegion.toUpperCase().replace(/^CN-/, '')] : undefined) ||
      chineseOrUnknown(rawRegion, '未知省州')
    : ''
  const city = rawCity
    ? (['CN', 'HK', 'MO', 'TW'].includes(code)
        ? cityOverrides[rawRegion.toUpperCase()]?.[rawCity.toLowerCase().replace(/[\s'’-]/g, '')] ||
          cities[rawCity.toLowerCase().replace(/[\s'’-]/g, '')]
        : undefined) || chineseOrUnknown(rawCity, '未知城市')
    : ''
  return [...new Set([country, region, city].filter(Boolean))].join(' · ') || '未知地区'
}
