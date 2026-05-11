// [Prep-03] Deterministic random to eliminate hydration mismatch
function seededRandom(seed: number) {
  let s = seed;
  return function rand() {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
export const rand = seededRandom(42);

export type Agent = {
  id: string;
  name: string;
  author: string;
  category: string;
  provider: string;
  capabilities: string[];
  description: string;
  price: string;
  runs: number;
  rating: number;
  avatar: string;
};

const categories = ['写作助手', '代码生成', '数据分析', '客户服务', '研究分析', '设计创意', '翻译润色', '营销文案', '教育辅导', '生活助手'];
const providers = ['OpenAI', 'Anthropic', 'Meta', 'Google', 'DeepSeek'];
const capabilityPool = ['多轮对话', 'RAG 检索', '工具调用', '代码执行', '联网搜索', '文件理解', '图像理解', '长文本'];
const authors = ['张毅', '李文博', 'Sara Lin', '王思齐', 'Daniel Wu', '陈灵犀', 'Mike Chen', '林一'];

const seedNames = [
  '代码评审专家', '论文润色官', 'SQL 解释器', '客服自动回复', '产品需求拆解',
  '电邮起草助手', '数据可视化', '会议纪要生成', '网页内容抽取', '小红书文案',
  'PPT 大纲生成', '面试模拟官', '知识库问答', '学习路径规划', '新闻摘要',
  '法律条款解读', '日程编排', '英文翻译润色', '广告创意生成', 'Bug 复盘',
  '简历优化器', '股票研报速读', '健身计划', '菜谱推荐'
];

export const agents: Agent[] = seedNames.map((name, i) => ({
  id: `agent-${i + 1}`,
  name,
  author: authors[i % authors.length],
  category: categories[i % categories.length],
  provider: providers[i % providers.length],
  capabilities: capabilityPool.slice(i % 3, (i % 3) + 3),
  description: `面向开发者和团队的「${name}」，提供稳定的输出与可调参数，适合接入到工作流中。`,
  price: i % 4 === 0 ? '免费' : `$${(i % 5) + 1}/月`,
  runs: 1200 + i * 437,
  rating: 4.5 + (i % 5) * 0.1,
  avatar: ['🟦', '🟪', '🟧', '🟩', '🟨', '🟫'][i % 6],
}));

export const featuredAgents = agents.slice(0, 6);

export { categories, providers, capabilityPool };

export const runs = [
  { id: 'r1', agent: '代码评审专家', status: 'success', duration: '2.4s', cost: '$0.012', timestamp: '今天 14:32', input: '帮我评审这段 React 组件的性能问题' },
  { id: 'r2', agent: '论文润色官', status: 'success', duration: '5.1s', cost: '$0.034', timestamp: '今天 13:08', input: '润色摘要的英文表达' },
  { id: 'r3', agent: 'SQL 解释器', status: 'error', duration: '0.8s', cost: '$0.001', timestamp: '昨天 22:15', input: '解释这条 join 查询' },
  { id: 'r4', agent: '客服自动回复', status: 'success', duration: '1.7s', cost: '$0.008', timestamp: '昨天 18:42', input: '客户咨询退款流程' },
  { id: 'r5', agent: '数据可视化', status: 'success', duration: '3.9s', cost: '$0.021', timestamp: '昨天 10:11', input: '把销售数据画成柱状图' },
  { id: 'r6', agent: '产品需求拆解', status: 'success', duration: '4.3s', cost: '$0.018', timestamp: '5月1日', input: '把这份需求拆成 6 个迭代任务' },
];

export const traceNodes = [
  { name: '入参解析', type: 'parser', start: 0, duration: 80, color: 'hsl(220, 90%, 60%)' },
  { name: '检索向量库', type: 'retrieval', start: 80, duration: 320, color: 'hsl(160, 70%, 50%)' },
  { name: '调用 GPT-5', type: 'llm', start: 400, duration: 1400, color: 'hsl(280, 70%, 60%)' },
  { name: '工具调用 search', type: 'tool', start: 600, duration: 480, color: 'hsl(38, 90%, 55%)' },
  { name: '调用 Claude 4.5', type: 'llm', start: 1820, duration: 540, color: 'hsl(280, 70%, 60%)' },
  { name: '出参格式化', type: 'parser', start: 2380, duration: 60, color: 'hsl(220, 90%, 60%)' },
];
