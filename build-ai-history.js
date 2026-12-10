#!/usr/bin/env node
/**
 * build-ai-history.js — 生成融合页 ai-history.html
 *
 * 数据源（唯一真源，更新时只改这两处）：
 *   1. history/era-1..5.json    1943-2025，条数以文件为准
 *   2. events/ai-2026.html      2026 年 1-9 月，183 条（从其 EVENTS 数组提取）
 *
 * 用法： node build-ai-history.js
 */
const fs = require('fs');
const path = require('path');
const ROOT = __dirname;
const EV = path.join(ROOT, 'events');
const HI = path.join(ROOT, 'history');

/* ---------- 1. 读取并归一化 ---------- */
const CATMAP = { // 2026 的 6 类 → 全史 9 维
  '模型发布': '架构', 'Agent与工具': 'Agent', '基础设施': '算力',
  '资本公司': '产业与资本', '政策监管': '治理监管', '开源研究': '基础理论',
};
const DIMS = ['基础理论', '算力', '架构', '训练方法', '推理能力', '多模态', 'Agent', '产业与资本', '治理监管'];
const DIMC = { 基础理论: '#9e8bd0', 算力: '#c9a227', 架构: '#7c9cb0', 训练方法: '#6a9e5f', 推理能力: '#d97757', 多模态: '#c96a8a', Agent: '#5fb0a8', 产业与资本: '#c96a5a', 治理监管: '#8f9aa8' };

const REC = [];
const ERAS = [];

// --- pre-2026 ---
for (let n = 1; n <= 5; n++) {
  const D = JSON.parse(fs.readFileSync(path.join(HI, `era-${n}.json`), 'utf8'));
  const e = D.era;
  const y0 = +e.range.match(/(\d{4})/)[1];
  const y1 = +e.range.match(/(\d{4})\s*$/)[1];
  const qlast = Math.min(12, Math.max(1, Math.round((n - 1) * 12 / 5)));
  ERAS.push({ id: e.id, name: e.name, range: e.range, headline: e.headline, color: e.color, from: e.range, to: null, y0, y1, span: 'pre' });
  D.events.forEach((ev, i) => {
    const m = String(ev.date).match(/(\d{4})/);
    const yr = m ? +m[1] : y0;
    REC.push({
      yr, dl: ev.date, ti: ev.title, ca: ev.cat, oc: ev.cat,
      kg: ev.type === 'breakthrough' ? 'b' : 'm', er: e.name, eid: e.id,
      wh: ev.what, wy: ev.why, i, sid: ev.id, dp: ev.dispute || '', src: ev.source || '',
    });
  });
}

// --- 2026 ---
const src = fs.readFileSync(path.join(EV, 'ai-2026.html'), 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
global.document = { getElementById: () => ({ addEventListener() {}, style: {}, classList: { add() {}, remove() {} } }), querySelectorAll: () => [], querySelector: () => null };
const cut = src.slice(src.indexOf('const EVENTS'), src.lastIndexOf('function '));
const E2026 = new Function(cut + '; return {EVENTS};')().EVENTS;

const QNAME = { 1: 'Q1 · 算力绑定与 Agent 立法', 2: 'Q2 · 平台之争与出口管制', 3: 'Q3 · 成本决战与治理三线' };
[1, 2, 3].forEach(q => {
  ERAS.push({ id: 5 + q, name: `2026 ${QNAME[q]}`, range: `2026 ${(q - 1) * 3 + 1}-${q * 3} 月`, headline: '', color: '#c96a5a', from: `2026 ${(q - 1) * 3 + 1} 月`, to: `${q * 3} 月`, y0: 2026 + (q - 1) * 0.25, y1: 2026 + q * 0.25 - 0.02, span: 'now' });
});
E2026.forEach((ev, i) => {
  const mm = +String(ev.d).match(/(\d{2})/)[0];
  const q = Math.ceil(mm / 3);
  const yq = String(ev.d).match(/(\d{2})\D+(\d{2})/);
  const mon = yq ? Math.max(+yq[1], +yq[2] > 12 ? +yq[1] : +yq[2]) : mm;
  REC.push({
    yr: 2026 + ((mon - 1) + 0.5) / 12, dl: ev.d, ti: ev.t,
    ca: CATMAP[ev.c] || '基础理论', oc: ev.c, kg: 'e', er: QNAME[q], eid: 5 + q,
    wh: ev.b, wy: ev.w, i,
  });
});
delete global.document;

const PRE = REC.filter(r => r.yr < 2026);
const NOW = REC.filter(r => r.yr >= 2026);

/* ---------- 2. 首页重点（引用现有事件，不另建内容源） ---------- */
const MILES = [
  { yr: 1950, t: '图灵测试', key: '图灵测试', label: '把问题变成判据' },
  { yr: 1956, t: 'AI 学科诞生', key: '达特茅斯', label: '一个领域有了名字' },
  { yr: 1986, t: '反向传播', key: '反向传播在 Nature', label: '神经网络重新出发' },
  { yr: 2012, t: 'AlexNet', key: 'AlexNet', label: '深度学习走向主流' },
  { yr: 2017, t: 'Transformer', key: 'Transformer', label: '语言模型的架构转折' },
  { yr: 2020, t: 'GPT-3', key: 'GPT-3：', label: '大规模预训练的跃迁' },
  { yr: 2022, t: 'ChatGPT', key: 'ChatGPT 发布', label: '从研究走进日常生活' },
  { yr: 2024, t: 'o1 · 推理时计算', key: 'o1：', label: '思考时间成为新变量' },
].map(m => ({ ...m, rid: REC.findIndex(r => Math.floor(r.yr) === m.yr && r.ti.includes(m.key)) }));
if (MILES.some(m => m.rid < 0)) throw new Error('首页里程碑未匹配到源事件');

/* ---------- 4. 组装 HTML ---------- */
const data = JSON.stringify({ ERAS, REC });
const T = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const QUIZ = [
  { q: '为什么 1969 年的《感知机》会导致神经网络停滞十余年？', tag: '奠基期', o: ['它证明神经网络在数学上不可实现', '它指出单层感知机无法表达 XOR，而多层训练在当时算力下不可行——这是关于算力的结论，不是死刑判决', '它证明反向传播算法是错的', '它与神经网络无关，只是心理学著作'], a: 1, e: 'Minsky 与 Papert 指出的是<b>单层</b>网络表达力上限，以及多层训练在当时算力下的不可行。这是算力结论——1986 年反向传播被工程化、2010 年后 GPU 算力到位，多层网络才真正解禁。把它读成「神经网络死刑判决」是本世纪最大的误读。' },
  { q: '1973 与 1987-1993 的两次寒冬，有什么共同机制？', tag: '寒冬', o: ['都是因为核心算法被证伪', '都是因为承诺超出了当时算力与数据能兑现的范围', '都是因为政府削减科研经费', '都是因为出现了更强的竞争者'], a: 1, e: 'Lighthill 报告的核心指控是组合爆炸无解——狭窄环境下的成功无法外推；1987 年 Lisp 机市场在通用工作站面前数月蒸发。两次都不是技术失败，而是<b>预期与可交付之间的落差</b>。这个规律到 2026 年仍然成立。' },
  { q: 'AlexNet（2012）成功的主要成因是什么？', tag: '革命', o: ['全新的卷积架构', '算力、数据、算法三者同时到位', '发明了 GPU', '击败了一个人工标注团队'], a: 1, e: '卷积网络 LeNet 早在 1989 年就有了，GPU 2006 年就有了。AlexNet 是<b>三者第一次同时到位</b>：1400 万标注图像、2 块消费级 GPU、深度 CNN + ReLU + dropout。单项创新都不新，组合才是突破。' },
  { q: 'Transformer 相对 RNN 的关键优势是什么？为什么这个优势在 2017 年后才充分显现？', tag: '革命', o: ['参数更少', '自注意力让训练完全并行、且路径长度恒为常数，而 RNN 必须按时间步串行', '不需要训练数据', '推理时不需要 GPU'], a: 1, e: '两条都指向同一个前提：<b>数据量和算力必须大到能吃完 RNN 的串行成本</b>。2017 年之前语料和算力都不够，RNN 的串行劣势可以忍受；两者越过临界点后，并行训练的优势才变成决定性优势。' },
  { q: '2020-01 的 Scaling Laws 与 2022-03 的 Chinchilla 结论，区别是什么？', tag: '大模型', o: ['Chinchilla 推翻了 Scaling Laws', '前者说明「做大」可预算，后者纠正了「做大」的方向——参数与数据应同步增长而非只堆参数', '两者是同一篇论文', 'Chinchilla 主张小模型更好'], a: 1, e: 'Kaplan 的结论是性能随算力幂律增长，让预训练可预算；Chinchilla 发现按 Kaplan 配方训出的模型<b>数据不足</b>，应把参数与 token 配到约 1:1。这不是推翻，是把方向从堆参数纠正为均衡扩展。' },
  { q: '为什么说 2024 年 9 月的 o1 是转折点？', tag: '大模型', o: ['它参数比前代大很多', '在训练完成后投入额外推理计算也能换准确率——test-time compute 成为独立于参数规模的第二条 scaling 轴', '它第一个开源', '它便宜了'], a: 1, e: '在此之前性能只从训练时算力来。o1 之后，<b>训练完成后在推理时投入计算同样有效</b>。这不是把曲线拉长，是新增一条正交轴——也是 2025-2026 整个推理模型竞赛的起点。' },
  { q: '2026 年 6 月发生了什么，让「已发布的模型」这个状态本身失去意义？', tag: '2026', o: ['模型质量问题被召回', 'Fable 5 因出口管制被 Anthropic 全球下线，上线仅 3 天', '定价争议', '被 OpenAI 拒绝接入'], a: 1, e: '触发点是 6/09 发布、SWE-Bench Pro 拿到 80.3%，仅 3 天后 6/12 商务部要求停止向外国公民开放，Anthropic 因无法按国籍分流而对全球关停。美国首次把出口管制直接施加在<b>已商用的模型本身</b>。' },
  { q: '2026 年 8 月中国厂商涨价、同时美国厂商降价，这个分水岭的驱动力是什么？', tag: '2026', o: ['政策补贴退坡', '中国 token 用量两年涨约 1000 倍，补贴无法延续；美国靠自有算力继续降价', '中美贸易战', '产品质量差距'], a: 1, e: '8/17 DeepSeek 缓存输入高峰价 +1100%，智谱年内第三轮涨价；同期 Gemini 3.7 Flash 直接腰斩。这是<b>两个市场朝相反方向走</b>，此后 9/10 DeepSeek 又以 $0.003/百万 token 回归，说明降价空间来自算法效率而非补贴。' },
  { q: 'Anthropic 招股材料里最关键的信息是什么？', tag: '2026', o: ['年化收入破 1000 亿', '算力是多年期固定承诺——未来数年云与算力合同达 5180 亿美元，已占运营费用 58%', '净亏损 420 亿', '估值 9650 亿'], a: 1, e: '单年亏损是历史，<b>多年期算力承诺是结构性约束</b>：即使收入增长放缓，已签订的账单不会同步下降。这是理解 2024-2026 巨额算力绑定投资（亚马逊 200 亿里程碑、谷歌 300 亿）的必要背景。' },
  { q: '从 82 年看，AI 寒冬与突破的共同规律是什么？', tag: '综合', o: ['资金周期', '寒冬源于承诺超出当时算力可兑现的范围，突破源于算力或算法跨过此前不可及的门槛', '领导人更替', '论文数量'], a: 1, e: '1973 Lighthill 断言组合爆炸无解、1987 Lisp 机市场在通用工作站前蒸发，都是可交付性崩塌；反向传播工程化、GPU 算力到位、Transformer 跨越串行临界点，都是门槛被跨过。<b>同一个机制，两种表现。</b>' },
];

// 答案轮转：避免正确答案全落在同一位置。解析均不引用选项字母，可安全轮转。
(function rotate() {
  const L = 'ABCD';
  QUIZ.forEach((q, i) => {
    const correct = q.o[q.a];
    const rest = q.o.filter((_, k) => k !== q.a);
    const pos = i % 4;                       // 第 i 题的正确项落到第 i%4 位
    const o = [];
    rest.forEach((t, k) => { if (k === pos) o.push(correct); o.push(t); });
    if (pos === 3) o.push(correct);
    q.o = o; q.a = pos;
  });
  const d = {};
  QUIZ.forEach(q => { d[L[q.a]] = (d[L[q.a]] || 0) + 1; });
  console.log('答案分布:', JSON.stringify(d), QUIZ.map(q => L[q.a]).join(''));
})();

const quizJSON = JSON.stringify(QUIZ);

/* ---------- 术语表：浅显解释，供页面弹出卡片使用 ---------- */
const GLOSSARY = [
  { id: 'turing-test', terms: ['图灵测试'], title: '图灵测试', plain: '不打开机器内部，只看对话：如果人分不清对面是人还是程序，就说它「通过」了测试。它测的是表现，不是是否真有意识。' },
  { id: 'perceptron', terms: ['感知机', 'Perceptron'], title: '感知机', plain: '最早的一层人工神经元分类器，像用一条直线把两类数据分开。它只能处理「线性可分」的问题，遇到 XOR 这类弯弯绕绕的关系就会卡住。' },
  { id: 'xor', terms: ['XOR'], title: 'XOR（异或）', plain: '一种「相同为假、不同为真」的逻辑关系。单层感知机画不出合适的分界线，因此成了早期神经网络的经典难题。' },
  { id: 'backprop', terms: ['反向传播'], title: '反向传播', plain: '训练神经网络的核心方法：先算出预测错在哪里，再从输出端往输入端一层层回传，告诉每个参数该往哪边拧一点。' },
  { id: 'nn', terms: ['神经网络'], title: '神经网络', plain: '把许多简单的「人工神经元」连成网络，从数据里自动学规律。今天的深度学习，就是它的多层加强版。' },
  { id: 'dl', terms: ['深度学习'], title: '深度学习', plain: '用很多层神经网络从数据里自动提取特征的方法。层数变深后，模型能学到更抽象的概念，但也更吃算力。' },
  { id: 'ml', terms: ['机器学习'], title: '机器学习', plain: '不靠人写死全部规则，而是让程序从例子中自己改进表现。深度学习是其中发展最快的一支。' },
  { id: 'connectionism', terms: ['连接主义', 'connectionism'], title: '连接主义', plain: '主张智能来自大量简单单元互联与学习，而不是手写规则。现代深度学习属于这条路线。' },
  { id: 'symbolism', terms: ['符号主义', '符号 AI'], title: '符号主义', plain: '用明确的符号、逻辑和规则来表达知识与推理。早期专家系统多走这条路，优点是可解释，短板是规则难穷尽现实。' },
  { id: 'expert-system', terms: ['专家系统'], title: '专家系统', plain: '把领域专家的经验写成「如果…那么…」规则，让程序像顾问一样给建议。曾在医疗、配置等领域短暂商业成功。' },
  { id: 'ai-winter', terms: ['AI 寒冬', '人工智能寒冬'], title: 'AI 寒冬', plain: '期望过高、成果跟不上时，资金与关注度骤降的低谷期。历史上较著名的有 1970 年代与 1980 年代末两次。' },
  { id: 'combinatorial', terms: ['组合爆炸'], title: '组合爆炸', plain: '可选路径随步骤成倍增加，很快多到算不过来。早期符号搜索常撞上这个问题。' },
  { id: 'cnn', terms: ['卷积神经网络', '卷积网络', 'CNN'], title: '卷积神经网络（CNN）', plain: '擅长从图像里抓局部图案（边缘、纹理、物体部件）的网络。滑动「小窗口」扫过画面，是深度学习视觉革命的主角之一。' },
  { id: 'rnn', terms: ['循环神经网络', 'RNN'], title: '循环神经网络（RNN）', plain: '按时间一步步读序列的网络，适合文字、语音这类有先后的数据。缺点是难并行，长距离记忆也容易丢。' },
  { id: 'lstm', terms: ['LSTM'], title: 'LSTM', plain: '带「遗忘门 / 输入门 / 输出门」的 RNN 改进版，更擅长记住较长上下文，曾是序列模型的主流选择。' },
  { id: 'gradient', terms: ['梯度消失'], title: '梯度消失', plain: '误差信号在深层网络里越传越弱，前面的层几乎学不动。像对远处喊话，声音传到时已经听不清了。' },
  { id: 'transformer', terms: ['Transformer'], title: 'Transformer', plain: '2017 年提出的架构，用自注意力一次看完整段输入，训练可以高度并行。后来几乎成为大语言模型的标准骨架。' },
  { id: 'attention', terms: ['自注意力', '注意力机制'], title: '自注意力', plain: '让模型自己决定：当前这个词更该关注句子里的哪些词。关系远近不再只靠「挨着坐」，而靠「相关性」。' },
  { id: 'gpu', terms: ['GPU'], title: 'GPU', plain: '原本为图像设计的并行计算芯片，很适合神经网络里大量相似的乘法累加。深度学习起飞，很大程度上靠它降成本、提速度。' },
  { id: 'tpu', terms: ['TPU'], title: 'TPU', plain: '谷歌为神经网络定制的加速芯片，目标是在训练与推理上比通用 GPU 更省、更快。' },
  { id: 'pretrain', terms: ['预训练'], title: '预训练', plain: '先在海量通用数据上把模型「打底」，学语言与世界常识；之后再针对具体任务做少量适配。' },
  { id: 'finetune', terms: ['指令微调', '微调'], title: '微调', plain: '在已经预训练好的模型上，再用更小、更针对性的数据继续训练，让它更会完成某类任务或更听话。' },
  { id: 'rlhf', terms: ['RLHF'], title: 'RLHF', plain: '全称大致是「基于人类反馈的强化学习」：用人的偏好当裁判，奖励更有用、更安全的回答，惩罚差的回答。' },
  { id: 'scaling', terms: ['Scaling Laws', 'scaling laws'], title: 'Scaling Laws', plain: '一组经验规律：在一定范围内，模型越大、数据越多、算力越多，表现往往可预测地变好。让「做大」从直觉变成可预算的工程。' },
  { id: 'chinchilla', terms: ['Chinchilla'], title: 'Chinchilla', plain: '一项重要纠正：只堆参数不够，参数量与训练数据量要大致匹配。同样算力下，「均衡扩展」往往优于「只把模型做大」。' },
  { id: 'token', terms: ['token', 'Token'], title: 'Token', plain: '模型读写文本的最小块，可能是词、字或更小的片段。计费、上下文长度常按 token 数计算。' },
  { id: 'params', terms: ['参数规模', '模型参数'], title: '参数', plain: '模型内部可学习的数字「旋钮」。参数越多，通常表达能力越强，但也更吃数据与算力。' },
  { id: 'compute', terms: ['算力'], title: '算力', plain: '训练和运行模型所需的计算能力。芯片、集群、电费与调度，都会变成实际瓶颈。' },
  { id: 'multimodal', terms: ['多模态'], title: '多模态', plain: '不止处理文字，还能理解或生成图像、音频、视频等多种信息形态。' },
  { id: 'llm', terms: ['大语言模型', '大模型'], title: '大模型', plain: '参数多、用海量数据预训练出来的通用模型。常见能力包括对话、写作、摘要、代码与简单推理。' },
  { id: 'agent', terms: ['Agent'], title: 'Agent', plain: '不只回答问题，还能拆解目标、调用工具、观察结果并继续行动的系统。关键是「会做」，而不只是「会说」。' },
  { id: 'tooluse', terms: ['工具调用', '函数调用', 'function calling'], title: '工具调用', plain: '模型在需要时调用搜索、代码执行、日历等外部能力，再把结果接回回答。让模型从「只会说」变成「能办事」。' },
  { id: 'moe', terms: ['混合专家', 'MoE'], title: '混合专家（MoE）', plain: '模型里有多组「专家」子网络，每次只激活其中一部分。目标是：总参数可以很大，但单次计算不必同样贵。' },
  { id: 'alignment', terms: ['对齐'], title: '对齐', plain: '让模型行为更符合人类意图与安全约束：有用、诚实、尽量不造成伤害。方法包括微调、偏好学习与安全策略等。' },
  { id: 'hallucination', terms: ['幻觉'], title: '幻觉', plain: '模型把不实内容说得很自信。听起来像真的，但不等于有依据——重要事实仍需核对。' },
  { id: 'rag', terms: ['RAG'], title: 'RAG', plain: '先检索相关资料，再据此生成回答。像开卷考试：先找书，再作答，有助于减少瞎编。' },
  { id: 'quantize', terms: ['量化'], title: '量化', plain: '用更少的位数存储模型权重（例如从高精度换成低精度），换取更小体积与更快推理，通常会有一点精度代价。' },
  { id: 'distill', terms: ['蒸馏'], title: '知识蒸馏', plain: '让较小的「学生」模型学习较大「教师」模型的本领，争取在更低成本下接近大模型表现。' },
  { id: 'ttc', terms: ['推理时计算', 'test-time compute', 'test-time'], title: '推理时计算', plain: '模型在回答问题时多花一些计算（多想几步），也可以换来更高准确率。性能不再只取决于训练时砸了多少算力。' },
  { id: 'export', terms: ['出口管制'], title: '出口管制', plain: '政府限制先进芯片、软件或模型对外出售与使用的政策工具。它会直接影响谁能训练、部署和访问前沿系统。' },
  { id: 'swebench', terms: ['SWE-Bench', 'SWE-Bench Pro'], title: 'SWE-Bench', plain: '用真实软件仓库里的缺陷来测试模型能否定位并修复代码的基准。分数越高，通常意味着工程落地能力越强。' },
  { id: 'mcp', terms: ['MCP'], title: 'MCP', plain: 'Model Context Protocol 的缩写：一种让 AI 应用用较统一的方式连接外部工具与数据源的协议，减少每次都定制接口。' },
  { id: 'agi', terms: ['AGI'], title: 'AGI', plain: 'Artificial General Intelligence（通用人工智能）的缩写：希望在多数认知任务上达到或超过人类水平的长期目标概念，不是某一个已交付产品的名字。' },
  { id: 'benchmark', terms: ['benchmark', 'Benchmark'], title: 'Benchmark', plain: '用来横评模型能力的标准测试集。方便比较，但分数不等于真实场景的全部表现，口径也常有差异。' },
];

const glossaryJSON = JSON.stringify(GLOSSARY);

function loadClosedYears() {
  const dir = path.join(HI, 'closed-years');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(name => name.endsWith('.json')).sort().map(name => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')));
}
const CLOSED = loadClosedYears();
const closedHtml = CLOSED.length ? `<section class="reading-note" aria-label="已收束的年度"><h2>已收束的年度</h2>${CLOSED.map(year => `<article class="narr"><p><b>${T(year.year)} · ${T(year.title || '')}</b></p><p>${T(year.thesis || '')}</p><p>${(year.directions || []).map(item => T(item.title)).join(' · ')}</p><p class="term-hint">来源 ${T(year.source || '')}。重点事件 ${ (year.keyEvents || []).length } 条。<a href="year/${T(year.year)}.html">${T(year.year)} 年内发展</a>仍保留原记录。</p></article>`).join('')}</section>` : '';

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,560;9..144,640&family=Noto+Sans+SC:wght@420;560&family=Noto+Serif+SC:wght@560;650&display=swap" rel="stylesheet">
<title>AI 发展全景 · 1943 → 2026</title>
<style>
:root{--bg:#efe6d4;--bg2:#e7dcc6;--card:#f7f1e4;--card2:#e5dcc8;--line:#d3c6ae;--tx:#1c1914;--tx2:#4a4338;--tx3:#74685a;--acc:#9d341f;--acc2:#9d341f;--ok:#326548;--no:#ac3737;--deep:#24352c;--mono:'Fraunces','Noto Serif SC',serif;--sans:'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif;--serif:'Noto Serif SC','Songti SC',serif;--radius:0}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth;scroll-padding-top:100px}
body{background:var(--bg);color:var(--tx);font-family:var(--sans);line-height:1.75;-webkit-font-smoothing:antialiased}
button,input{font:inherit}button{cursor:pointer}button,a,input,summary{-webkit-tap-highlight-color:transparent}
button:focus-visible,a:focus-visible,input:focus-visible,summary:focus-visible{outline:3px solid var(--acc);outline-offset:4px}
button{color:inherit}a{color:var(--acc)}
.wrap{max-width:1240px;margin:0 auto;padding:0 40px 48px}
.masthead{display:flex;align-items:flex-end;justify-content:space-between;padding:8px 0 14px;border-bottom:3px solid var(--tx);box-shadow:0 1px 0 var(--acc);gap:16px}
.brand{display:flex;align-items:baseline;gap:12px;font-family:var(--serif);font-size:1rem;font-weight:650;letter-spacing:.01em}
.brandmark{font-family:var(--mono);font-weight:640;font-size:1.35rem;letter-spacing:-.04em;border-bottom:2px solid var(--acc);background:none;color:var(--tx);padding:0}
.edition{font-size:.75rem;color:var(--tx3);letter-spacing:.04em}.edition a{color:inherit;text-decoration:none}.edition a:hover{color:var(--acc)}
.sitenav{display:flex;gap:22px;flex-wrap:wrap;padding:16px 0 0;font-family:var(--serif);font-size:.92rem}.sitenav a{color:var(--tx2);text-decoration:none}.sitenav a[aria-current=page]{color:var(--acc);box-shadow:inset 0 -2px 0 var(--acc)}
.hero{display:grid;grid-template-columns:1.5fr 1fr;gap:64px;align-items:center;padding:52px 0 36px}
.eyebrow{font-size:.72rem;letter-spacing:.13em;color:var(--acc);font-weight:650;margin-bottom:16px}
.hero h1{font-family:var(--serif);font-size:clamp(2.2rem,4.4vw,3.6rem);font-weight:650;letter-spacing:-.03em;line-height:1.22;margin-bottom:20px}
h2,h3{font-family:var(--serif)}
.hero h1 em{font-style:normal;color:var(--acc)}
.hero .sub{color:var(--tx2);font-size:.94rem;max-width:560px;line-height:1.9}
.hero-actions{display:flex;gap:12px;margin-top:24px;flex-wrap:wrap}
.btn{background:var(--deep);border:1px solid var(--deep);color:var(--card);padding:10px 18px;border-radius:7px;font-size:.85rem;font-weight:600}
.btn:hover{background:#385647}.btn.secondary{background:transparent;color:var(--tx);border-color:var(--line)}.btn.secondary:hover{background:var(--bg2)}
.hero-map{position:relative;border-left:1px solid var(--line);padding-left:32px}
.hero-map .map-label{color:var(--tx3);font-size:.72rem;letter-spacing:.1em;margin-bottom:16px}
.map-row{display:flex;gap:20px;align-items:center;padding:8px 0;position:relative;font-size:.86rem}
.map-row::before{content:'';position:absolute;left:-36px;width:7px;height:7px;border-radius:50%;background:var(--bg);border:2px solid var(--tx3)}
.map-row:last-child::before{border-color:var(--acc);background:var(--acc)}
.map-row span{font:.75rem var(--mono);color:var(--tx3);width:44px;flex-shrink:0}
.map-row strong{font-weight:550}.map-row:last-child strong{color:var(--acc)}
.stats{display:grid;grid-template-columns:repeat(4,1fr);padding:24px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.stat{padding:0 28px;border-left:1px solid var(--line)}.stat:first-child{padding-left:0;border:0}
.stat b{font:500 1.8rem/1.3 var(--mono);letter-spacing:-.05em;margin-right:8px;color:var(--deep)}.stat span{font-size:.75rem;color:var(--tx3);display:block;margin-top:6px}
.tabs{position:sticky;top:0;z-index:5;display:flex;gap:32px;border-bottom:1px solid var(--line);margin:0 0 32px;background:var(--bg);padding-top:8px}
.tab{background:none;border:none;color:var(--tx3);padding:14px 0;font-size:.9rem;border-bottom:3px solid transparent;white-space:nowrap;display:flex;align-items:center;gap:8px}
.tab .tab-num{font:.65rem var(--mono);opacity:.75}.tab:hover{color:var(--tx)}.tab.on{color:var(--acc);border-bottom-color:var(--acc);font-weight:650}
.panel{display:none}.panel.on{display:block}
.section-head{display:flex;justify-content:space-between;align-items:end;gap:16px;margin:36px 0 20px}
.section-head:first-child{margin-top:0}.section-head h2{font-size:1.3rem;font-weight:650;letter-spacing:-.03em;line-height:1.4}.section-head p{font-size:.8rem;color:var(--tx3);margin-top:5px}.section-index{font:.72rem var(--mono);color:var(--acc);display:block;margin-bottom:8px}
.section-link{border:none;background:none;color:var(--acc);font-size:.8rem;white-space:nowrap;padding:8px 0}
.roadmap{display:grid;grid-template-columns:repeat(5,1fr);background:var(--card);border:1px solid var(--line);border-radius:var(--radius);overflow:hidden}
.phase{text-align:left;border:none;background:none;padding:24px 20px;position:relative;border-right:1px solid var(--line);display:flex;flex-direction:column;align-items:start}
.phase:last-child{border-right:0}.phase:hover{background:var(--bg2)}
.phase-step{display:flex;justify-content:space-between;width:100%;font:.7rem var(--mono);color:var(--tx3);padding-bottom:24px}.phase-dot{width:9px;height:9px;background:var(--phase);border-radius:50%;box-shadow:0 0 0 4px var(--bg2);margin-top:2px}
.phase .range{font:.73rem var(--mono);color:var(--tx3);margin-bottom:8px}.phase h3{font-size:.99rem;line-height:1.5;margin-bottom:8px}.phase p{font-size:.76rem;color:var(--tx2);line-height:1.8}.phase small{font-size:.7rem;color:var(--tx3);margin-top:auto;padding-top:20px}
.winter-note{display:flex;align-items:center;gap:20px;padding:16px 4px;color:var(--tx2);font-size:.77rem;flex-wrap:wrap;border-bottom:1px solid var(--line)}
.winter-note b{color:var(--deep);font-weight:600}.winter-note button{background:none;border:none;color:var(--tx2);font-size:inherit;text-align:left}.winter-note button:hover{color:var(--acc)}
.milestones{display:grid;grid-template-columns:repeat(4,1fr);gap:0;border-top:1px solid var(--line);border-left:1px solid var(--line);border-radius:var(--radius);overflow:hidden}
.milestone{background:var(--card);border:none;border-right:1px solid var(--line);border-bottom:1px solid var(--line);padding:24px;text-align:left;display:flex;flex-direction:column;align-items:start;transition:background .15s}
.milestone:hover{background:var(--bg2)}.mile-year{font:500 1.65rem var(--mono);color:var(--acc);letter-spacing:-.06em;margin-bottom:20px}.mile-label{font-size:.7rem;color:var(--tx3);margin-bottom:4px}.milestone h3{font-size:1rem;font-weight:650;line-height:1.5;margin-bottom:12px}.milestone p{font-size:.78rem;color:var(--tx2);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;line-height:1.85}.mile-more{font-size:.7rem;color:var(--acc);margin-top:auto;padding-top:20px}
.recent{background:var(--deep);color:var(--card);padding:28px;border-radius:var(--radius);margin-top:36px}.recent .section-head{margin-top:0}.recent .section-head h2{color:var(--card)}.recent .section-head p,.recent .section-index{color:#b7c9be}.recent .section-link{color:#e9b29b}
.quarters{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.quarter{background:none;border:none;border-top:1px solid #60766b;text-align:left;color:var(--card);padding:16px 0 0}.quarter:hover h3{color:#e9b29b}.quarter-meta{display:flex;justify-content:space-between;font:.72rem var(--mono);color:#b7c9be;margin-bottom:12px}.quarter h3{font-size:.93rem;line-height:1.6;font-weight:550;margin-bottom:8px}.quarter p{font-size:.73rem;color:#b7c9be;line-height:1.8}.quarter small{display:block;margin-top:16px;color:#e9b29b;font-size:.73rem}
.reading-note{margin-top:28px}.reading-note summary{font-size:.87rem;font-weight:600;padding:16px 0;cursor:pointer}.narr{border-left:2px solid var(--acc);padding:4px 0 4px 20px;margin-bottom:24px;font-size:.88rem;color:var(--tx2);max-width:960px;line-height:1.95}.narr b{color:var(--tx);font-weight:600}.narr p+p{margin-top:14px}
.searchbar{display:flex;gap:12px;margin-bottom:20px;align-items:center}.searchbox{position:relative;flex:1}.searchbox span{position:absolute;left:16px;top:10px;color:var(--tx3)}.searchbox input{width:100%;padding:11px 16px 11px 44px;background:var(--card);border:1px solid var(--line);border-radius:8px;color:var(--tx);font-size:.87rem}.searchbox input::placeholder{color:var(--tx3)}
.fbar{display:flex;flex-direction:column;gap:12px;margin-bottom:24px}.filter-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.chip{background:transparent;border:1px solid var(--line);color:var(--tx2);padding:5px 12px;border-radius:6px;font-size:.76rem}.chip:hover{background:var(--bg2)}.chip.on{background:var(--deep);border-color:var(--deep);color:var(--card)}.lab{font-size:.76rem;color:var(--tx3);margin-right:8px;min-width:30px}.resultbar{display:flex;justify-content:space-between;gap:12px;color:var(--tx3);font-size:.75rem;margin-bottom:16px}.resultbar strong{color:var(--tx);font-weight:550}
.era{margin-bottom:12px}.erh{width:100%;background:var(--card);border:1px solid var(--line);border-radius:9px;padding:20px;text-align:left;display:flex;gap:16px;align-items:center}.erh:hover{background:var(--bg2)}.erh .ec{width:4px;align-self:stretch;border-radius:2px;flex-shrink:0}.erh .en{font-weight:650;font-size:1rem;display:block}.erh .er{font-size:.73rem;color:var(--tx3);font-family:var(--mono)}.erh .ec2{font-size:.78rem;color:var(--tx2);flex:1;line-height:1.8}.erh .ecn{font:.7rem var(--mono);color:var(--tx3);white-space:nowrap}.chevron{color:var(--tx3);font-size:1.1rem;transition:transform .15s}.era.open>.erh>.chevron{transform:rotate(90deg)}
.erb{display:none;padding:16px 0 4px 24px;border-left:1px solid var(--line);margin:0 0 0 22px}.era.open .erb{display:block}.era.open .erh{border-color:#9aaba0}
.ev{position:relative;background:var(--card);border:1px solid var(--line);border-left:3px solid var(--line);border-radius:8px;margin-bottom:10px;overflow:hidden}.ev.bt{background:#faf7ef}.ev-h{width:100%;background:none;border:none;text-align:left;padding:16px;display:flex;gap:16px;align-items:flex-start}.ev-h:hover{background:var(--bg2)}.ev-d{font:.73rem/1.7 var(--mono);color:var(--tx3);flex-shrink:0;min-width:78px;padding-top:2px}.ev-t{font-size:.89rem;font-weight:550;flex:1;line-height:1.7}.ev.bt .ev-t::before{content:'✦ ';color:var(--acc)}.tag{font-size:.65rem;padding:2px 8px;border-radius:4px;background:var(--bg2);color:var(--tx2);flex-shrink:0;margin-top:3px;white-space:nowrap}.ev-b{display:none;padding:0 20px 20px 110px;font-size:.87rem;color:var(--tx2);line-height:1.9}.ev.open .ev-b{display:block}.ev.open .ev-h .chevron{transform:rotate(90deg)}.ev-b p{margin-bottom:12px}.ev-src{margin-top:8px;font-size:.75rem;color:var(--tx3);word-break:break-all}.why{background:var(--bg2);border-left:2px solid var(--acc);padding:12px 16px;border-radius:0 6px 6px 0;font-size:.84rem}.why b{color:var(--acc)}
.empty{border:1px dashed var(--line);border-radius:var(--radius);padding:48px 24px;text-align:center;color:var(--tx2)}.empty b{display:block;color:var(--tx);margin-bottom:8px}.empty p{font-size:.83rem;margin-bottom:20px}
.dimgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}.dim{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);padding:24px}.dim h3{font-size:.98rem;margin-bottom:12px;display:flex;justify-content:space-between;align-items:baseline;gap:8px}.dim h3 span{font-size:.7rem;color:var(--tx3);font-weight:400;font-family:var(--mono)}.dim .bar{height:4px;background:var(--card2);border-radius:2px;margin-bottom:16px;overflow:hidden}.dim .bar i{display:block;height:100%}.dim ul{list-style:none}.dim li{border-bottom:1px solid var(--line)}.dim li:last-child{border:none}.dim-event{background:none;border:none;text-align:left;width:100%;padding:10px 0;font-size:.8rem;color:var(--tx2);line-height:1.8}.dim-event:hover{color:var(--acc)}.dim-event .d{display:block;font:.67rem var(--mono);color:var(--tx3);margin-bottom:3px}
.sbar{background:var(--deep);color:var(--card);border-radius:var(--radius);padding:24px;display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;flex-wrap:wrap;gap:20px}.sbar b{font:500 1.8rem var(--mono)}.score-label{font-size:.76rem;color:#b7c9be}.score-actions{display:flex;gap:16px;align-items:center}.score-actions span{font-size:.8rem;color:#b7c9be}.sbar .btn{background:var(--card);color:var(--deep)}.pbar{height:4px;background:#60766b;border-radius:3px;overflow:hidden;margin-top:12px;width:180px}.pbar i{display:block;height:100%;background:#e9b29b;transition:width .2s}
.qbox{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);padding:28px;margin-bottom:16px}.qm{display:flex;justify-content:space-between;margin-bottom:12px}.qn{font:.72rem var(--mono);color:var(--tx3)}.qt{font-size:.7rem;padding:2px 8px;border-radius:4px;background:var(--bg2);color:var(--tx2)}.qtext{font-size:1rem;font-weight:600;margin-bottom:20px;line-height:1.8}.opts{display:flex;flex-direction:column;gap:8px}.opt{background:var(--bg);border:1px solid var(--line);border-radius:7px;padding:12px 16px;text-align:left;color:var(--tx2);font-size:.87rem;display:flex;gap:12px;line-height:1.8}.opt:hover:not(.d){background:var(--bg2);border-color:#9aaba0}.opt .k{font:.75rem/2 var(--mono);color:var(--tx3);flex-shrink:0}.opt.ok{background:#edf4ed;border-color:var(--ok);color:var(--ok)}.opt.no{background:#fbefea;border-color:var(--no);color:var(--no)}.opt.d{cursor:default}.exp{margin-top:16px;padding:16px;background:var(--bg2);border-left:2px solid var(--acc);border-radius:0 6px 6px 0;font-size:.85rem;color:var(--tx2);display:none;line-height:1.9}.exp.show{display:block}
footer{border-top:1px solid var(--line);margin-top:40px;padding:18px 0 8px;color:var(--tx3)}.footer-label{font:.78rem var(--mono);letter-spacing:.04em;color:var(--tx3);margin:0}.upd{font-size:.76rem;color:var(--tx3);padding-top:16px}.upd b{color:var(--tx2)}
.term{display:inline;margin:0;padding:0;border:none;background:none;color:inherit;font:inherit;line-height:inherit;border-bottom:1px dashed color-mix(in srgb,var(--acc) 55%,var(--line));border-radius:0;cursor:help;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.term:hover,.term[aria-expanded="true"]{color:var(--acc);border-bottom-color:var(--acc)}
.term-pop{position:fixed;z-index:40;width:min(340px,calc(100vw - 32px));background:var(--card);color:var(--tx);border:1px solid var(--line);border-radius:10px;box-shadow:0 12px 40px rgba(36,44,41,.12),0 2px 8px rgba(36,44,41,.06);padding:18px 18px 16px;opacity:0;transform:translateY(6px);pointer-events:none;transition:opacity .16s ease,transform .16s ease}
.term-pop.show{opacity:1;transform:translateY(0);pointer-events:auto}
.term-pop-kicker{font:.68rem var(--mono);letter-spacing:.08em;color:var(--acc);margin-bottom:8px}
.term-pop h3{font-size:1.02rem;font-weight:650;letter-spacing:-.02em;line-height:1.4;margin-bottom:10px;padding-right:28px}
.term-pop-body{font-size:.84rem;color:var(--tx2);line-height:1.85}
.term-pop-close{position:absolute;top:10px;right:10px;width:28px;height:28px;border:none;background:transparent;color:var(--tx3);font-size:1.2rem;line-height:1;border-radius:6px}
.term-pop-close:hover{background:var(--bg2);color:var(--tx)}
.term-hint{font-size:.75rem;color:var(--tx3)}
@media(prefers-reduced-motion:reduce){.term-pop{transition:none}}
@media(min-width:1000px){.phase h3{white-space:nowrap}}
@media(max-width:1000px){.hero{gap:32px}.wrap{padding:0 28px 40px}.roadmap{grid-template-columns:repeat(3,1fr)}.phase{border-bottom:1px solid var(--line)}.phase:nth-child(3){border-right:0}.phase:nth-child(n+4){border-bottom:0}.milestones{grid-template-columns:repeat(2,1fr)}.dimgrid{grid-template-columns:repeat(2,1fr)}.stat{padding:0 20px}.erh .ec2{display:none}}
@media(max-width:640px){.wrap{padding:0 20px 32px}.masthead{padding:20px 0}.edition{font-size:.65rem}.hero{grid-template-columns:1fr;padding:32px 0 28px;gap:24px}.hero h1{font-size:2.15rem}.hero .sub{font-size:.87rem}.hero-map{display:none}.stats{grid-template-columns:repeat(2,1fr);gap:20px 0;padding:20px 0}.stat{padding:0 16px}.stat:nth-child(3){border:0;padding-left:0}.stat b{font-size:1.5rem}.stat span{font-size:.7rem}.tabs{gap:0;justify-content:space-between;margin-bottom:24px}.tab{font-size:.78rem;padding:12px 0}.tab-num{display:none}.section-head{align-items:start;margin:28px 0 16px}.section-head h2{font-size:1.15rem}.section-head p{font-size:.74rem}.section-link{font-size:.73rem}.roadmap{grid-template-columns:1fr}.phase{padding:16px 20px 16px 64px;border-right:0;border-bottom:1px solid var(--line)!important}.phase:last-child{border-bottom:0!important}.phase-step{position:absolute;left:20px;top:20px;width:auto;padding:0}.phase-dot{display:none}.phase .range{font-size:.68rem;margin-bottom:4px}.phase h3{margin-bottom:4px}.phase small{padding-top:8px}.milestone{padding:20px 16px}.mile-year{font-size:1.4rem;margin-bottom:16px}.milestone h3{font-size:.89rem}.milestone p{font-size:.74rem;-webkit-line-clamp:4}.mile-label{font-size:.65rem}.winter-note{gap:8px 16px}.winter-note b{width:100%}.recent{padding:20px}.quarters{grid-template-columns:1fr;gap:20px}.searchbar{align-items:stretch;flex-wrap:wrap}.searchbox{flex-basis:100%}.searchbar .btn{font-size:.75rem;padding:8px 12px}.chip{font-size:.71rem;padding:5px 9px}.filter-row{gap:6px}.lab{width:100%;margin:0}.erh{padding:16px;gap:12px}.erh .en{font-size:.9rem}.erh .ecn{font-size:.63rem;margin-left:auto}.erb{padding-left:12px;margin-left:16px}.ev-h{flex-wrap:wrap;gap:6px 10px;padding:12px}.ev-d{min-width:0;width:100%;font-size:.67rem}.ev-t{font-size:.83rem;flex-basis:70%}.tag{font-size:.6rem}.ev-h .chevron{display:none}.ev-b{padding:0 12px 16px;font-size:.83rem}.dimgrid{grid-template-columns:1fr}.dim{padding:20px}.narr{font-size:.83rem;padding-left:16px}.qbox{padding:20px}.qtext{font-size:.9rem}.opt{font-size:.82rem;padding:10px 12px}.sbar{padding:20px}.score-actions{flex-wrap:wrap}.resultbar{font-size:.69rem}.resultbar span:last-child{display:none}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*::before,*::after{transition:none!important}}
</style>
</head>
<body>
<div class="wrap">

<header class="masthead">
  <div class="brand"><span class="brandmark">AI</span><span>发展全景 <span style="font-weight:400;color:var(--tx3)">/ ATLAS</span></span></div>
  <span class="edition"><a href="index.html">档案首页</a> · 1943—2026</span>
</header>
<nav class="sitenav" aria-label="档案分区"><a href="ai-history.html" aria-current="page">全景</a><a href="year/index.html">年内</a><a href="companies/index.html">公司</a><a href="nv/index.html">NV</a><a href="products/index.html">产品</a><a href="models/index.html">模型</a><a href="research/index.html">前沿</a><a href="people/index.html">人物</a><a href="evals/index.html">评测</a><a href="papers/index.html">论文</a><a href="study/index.html">精进</a><a href="practice/index.html">实务</a></nav>
<section class="hero" aria-label="AI 历史导读">
  <div>
    <p class="eyebrow">THE EVOLUTION OF ARTIFICIAL INTELLIGENCE</p>
    <h1>理解 AI 的过去，<br><em>看清每一次转折。</em></h1>
    <p class="sub">从一个数学神经元，到会推理、会使用工具的模型。沿着关键突破、产业变迁与两次寒冬，建立自己的 AI 发展地图。</p>
    <div class="hero-actions"><button class="btn" id="start-explore">探索关键里程碑 ↓</button><button class="btn secondary" data-view="tl">浏览完整时间线 ↗</button></div>
  </div>
  <div class="hero-map" aria-label="五个学习线索">
    <p class="map-label">从「能否思考」到「如何行动」</p>
    <div class="map-row"><span>1943</span><strong>神经元 · 智能的数学起点</strong></div>
    <div class="map-row"><span>1986</span><strong>学习 · 从数据中调整权重</strong></div>
    <div class="map-row"><span>2012</span><strong>深度 · 算力与数据相遇</strong></div>
    <div class="map-row"><span>2017</span><strong>注意力 · 语言模型的新架构</strong></div>
    <div class="map-row"><span>2020+</span><strong>大模型 · 推理与工具调用</strong></div>
  </div>
</section>
<div class="stats" aria-label="档案收录统计">
  <div class="stat"><b>${REC.length}</b><span>收录事件 · 跨越 83 年</span></div>
  <div class="stat"><b>${PRE.filter(r => r.kg === 'b').length}</b><span>历史技术突破 · 重点理解</span></div>
  <div class="stat"><b>${ERAS.filter(e => e.span === 'pre').length}</b><span>历史阶段 · 建立全局脉络</span></div>
  <div class="stat"><b>${NOW.length}</b><span>2026 事件 · 1—9 月追踪</span></div>
</div>
<nav class="tabs" aria-label="学习视图">
  <button class="tab on" data-t="ov" aria-current="page"><span class="tab-num">01</span>发展全景</button>
  <button class="tab" data-t="tl"><span class="tab-num">02</span>详细时间线</button>
  <button class="tab" data-t="dm"><span class="tab-num">03</span>技术维度</button>
  <button class="tab" data-t="qz"><span class="tab-num">04</span>知识测验</button>
</nav>
<main>
<section class="panel on" id="p-ov" aria-label="发展全景">
  <div class="section-head"><div><span class="section-index">01 / THE BIG PICTURE</span><h2>先看脉络，再读事件</h2><p>五个阶段串起 AI 历史。点击阶段，展开其中的故事。</p></div><button class="section-link" data-view="tl">完整 ${REC.length} 条事件档案 ↗</button></div>
  <div class="roadmap" id="roadmap"></div>
  <div class="winter-note"><b>发展并非一直向上</b><button id="winter-one">1973 · 第一次 AI 寒冬 ↗</button><button id="winter-two">1987 · 第二次 AI 寒冬 ↗</button><span>把挫折放回技术与产业的背景中理解。</span></div>
  <div class="section-head" id="milestone-heading"><div><span class="section-index">02 / TURNING POINTS</span><h2>改变方向的关键时刻</h2><p>从现有档案精选八个入口。点击查看发生了什么，以及为什么重要。</p></div><button class="section-link" id="all-breakthroughs">查看全部技术突破 ↗</button></div>
  <div class="milestones" id="milestones"></div>
  <section class="recent" aria-label="2026 事件追踪">
    <div class="section-head"><div><span class="section-index">03 / INDUSTRY WATCH</span><h2>把历史接到当下</h2><p>2026 年 1—9 月档案，按季度观察技术、资本与治理。</p></div><button class="section-link" id="recent-events">浏览事件 ↗</button></div>
    <div class="quarters" id="quarters"></div>
  </section>
  <details class="reading-note"><summary>阅读手记 · 如何理解这些转折</summary><div class="narr" id="narr"></div></details>
  ${closedHtml}
  <p class="upd"><b>阅读提示：</b>1–9 月的事件仍在这条时间线里。10 月以来核对过的官方发布写在 <a href="year/index.html">年内发展</a>，还没有收成完整月志。年终把判断收束后，会出现在上面的「已收束的年度」。标注「⚠ 待核」的条目请在引用前复核。</p>
</section>

<section class="panel" id="p-tl" aria-label="详细时间线">
  <div class="section-head"><div><span class="section-index">02 / TIMELINE</span><h2>沿时间，读懂每一步</h2><p>搜索关键词，或按阶段与事件类型筛选。展开事件查看背景与意义。</p></div></div>
  <div class="searchbar"><label class="searchbox"><span aria-hidden="true">⌕</span><input id="search" type="search" aria-label="搜索事件" placeholder="搜索事件、模型、机构或关键词…"></label><button class="btn secondary" id="expand-all" aria-expanded="false">展开全部阶段</button><button class="btn secondary" id="clear-filters">重置筛选</button></div>
  <div class="fbar" id="fb"></div>
  <div class="resultbar"><strong id="result-count" role="status" aria-live="polite"></strong><span class="term-hint">✦ 技术突破 · 展开详情后，虚线术语可点开解释</span></div>
  <div id="tl"></div>
</section>

<section class="panel" id="p-dm" aria-label="技术维度">
  <div class="section-head"><div><span class="section-index">03 / CONNECTIONS</span><h2>把分散的突破，连成技术主线</h2><p>按档案分类重排技术突破。点击事件，回到完整的时间背景。</p></div></div>
  <div class="narr" id="dmnarr"></div>
  <div class="dimgrid" id="dims"></div>
</section>

<section class="panel" id="p-qz" aria-label="知识测验">
  <div class="section-head"><div><span class="section-index">04 / CHECK YOUR UNDERSTANDING</span><h2>记住事件，也理解原因</h2><p>十道题检查你的理解。选择答案后查看解析；题目沿用原始档案内容。</p></div></div>
  <div class="sbar">
    <div><div class="score-label">得分</div><b id="sc" role="status" aria-live="polite">0 / 0</b>
      <div class="pbar"><i id="pfill" style="width:0%"></i></div></div>
    <div class="score-actions">
      <span id="pct">已答 0</span>
      <button class="btn" id="reset">重新开始</button></div>
  </div>
  <div id="qz"></div>
</section>
</main>

<footer>
  <p class="footer-label">Dev. By N.Z</p>
</footer>
</div>

<div id="term-pop" class="term-pop" hidden role="dialog" aria-modal="false" aria-labelledby="term-pop-title">
  <button type="button" class="term-pop-close" id="term-pop-close" aria-label="关闭术语解释">×</button>
  <p class="term-pop-kicker">术语解释</p>
  <h3 id="term-pop-title"></h3>
  <p class="term-pop-body" id="term-pop-body"></p>
</div>

<script>
const DATA = ${data};
const DIMS = ${JSON.stringify(DIMS)};
const DIMC = ${JSON.stringify(DIMC)};
const QUIZ = ${quizJSON};
const MILES = ${JSON.stringify(MILES)};
const GLOSSARY = ${glossaryJSON};
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const KG={b:'技术突破',m:'里程碑',e:'事件'};
let fE=null,fK=null,query='';
const motion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';

/* 术语弹出卡片：按词长优先匹配，英文用词界，中文直接匹配 */
const TERM_LOOKUP=(()=>{const m=new Map();GLOSSARY.forEach(g=>g.terms.forEach(t=>m.set(t,g)));return m;})();
const TERM_RE=(()=>{
  const parts=GLOSSARY.flatMap(g=>g.terms).sort((a,b)=>b.length-a.length).map(t=>{
    const e=t.replace(/[.*+?^\${}()|[\\]\\\\]/g,'\\\\$&');
    return /^[A-Za-z]/.test(t)?'\\\\b'+e+'\\\\b':e;
  });
  return new RegExp('('+parts.join('|')+')','g');
})();
let termAnchor=null;
function annotateText(text){
  return String(text).replace(TERM_RE,m=>{
    const g=TERM_LOOKUP.get(m);if(!g)return m;
    return '<span class="term" data-term="'+g.id+'" tabindex="0" role="button" aria-expanded="false" aria-haspopup="dialog">'+m+'</span>';
  });
}
function annotateHtml(html){
  return String(html).replace(/(<[^>]+>)|([^<]+)/g,(all,tag,text)=>tag?tag:annotateText(text));
}
function annotatePlain(s){return annotateText(esc(s))}
function closeTermPop(){
  const pop=$('term-pop');if(!pop||pop.hidden)return;
  pop.classList.remove('show');pop.hidden=true;
  if(termAnchor){termAnchor.setAttribute('aria-expanded','false');termAnchor=null}
}
function placeTermPop(anchor){
  const pop=$('term-pop');const r=anchor.getBoundingClientRect();
  const pw=pop.offsetWidth||320,ph=pop.offsetHeight||160;
  let left=r.left+r.width/2-pw/2;let top=r.bottom+10;
  left=Math.max(12,Math.min(left,window.innerWidth-pw-12));
  if(top+ph>window.innerHeight-12&&r.top>ph+20)top=r.top-ph-10;
  pop.style.left=left+'px';pop.style.top=Math.max(12,top)+'px';
}
function openTermPop(anchor){
  const g=GLOSSARY.find(x=>x.id===anchor.dataset.term);if(!g)return;
  if(termAnchor&&termAnchor!==anchor)termAnchor.setAttribute('aria-expanded','false');
  termAnchor=anchor;anchor.setAttribute('aria-expanded','true');
  $('term-pop-title').textContent=g.title;
  $('term-pop-body').textContent=g.plain;
  const pop=$('term-pop');pop.hidden=false;placeTermPop(anchor);
  requestAnimationFrame(()=>pop.classList.add('show'));
}
function toggleTerm(el){
  if(termAnchor===el&&!$('term-pop').hidden){closeTermPop();return}
  openTermPop(el);
}
function bindTerms(root){
  (root||document).querySelectorAll('.term').forEach(el=>{
    if(el.dataset.bound)return;el.dataset.bound='1';
    el.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();toggleTerm(el)});
    el.addEventListener('keydown',e=>{
      if(e.key!=='Enter'&&e.key!==' ')return;
      e.preventDefault();e.stopPropagation();toggleTerm(el);
    });
  });
}
document.addEventListener('click',e=>{
  const pop=$('term-pop');if(pop.hidden)return;
  if(pop.contains(e.target)||(termAnchor&&termAnchor.contains(e.target)))return;
  closeTermPop();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeTermPop()});
window.addEventListener('resize',()=>{if(termAnchor&&!$('term-pop').hidden)placeTermPop(termAnchor)});
window.addEventListener('scroll',()=>{if(termAnchor&&!$('term-pop').hidden)placeTermPop(termAnchor)},true);
$('term-pop-close').onclick=e=>{e.stopPropagation();closeTermPop()};

function eraColor(id){const e=DATA.ERAS.find(x=>x.id===id);return e?e.color:'#3d3730'}

function switchView(view,scroll=true){
  document.querySelectorAll('.tab').forEach(t=>{
    const active=t.dataset.t===view;t.classList.toggle('on',active);
    if(active)t.setAttribute('aria-current','page');else t.removeAttribute('aria-current');
  });
  document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('on',p.id==='p-'+view));
  if(scroll)document.querySelector('.tabs').scrollIntoView({behavior:motion(),block:'start'});
}
function syncFilters(){
  document.querySelectorAll('[data-e]').forEach(b=>{
    const active=(b.dataset.e?+b.dataset.e:null)===fE;b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active));
  });
  document.querySelectorAll('[data-k]').forEach(b=>{
    const active=(b.dataset.k||null)===fK;b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active));
  });
}
function openTimeline(era=null,kind=null,scroll=true){
  fE=era;fK=kind;query='';$('search').value='';syncFilters();renderTL();switchView('tl',scroll);
}
function openEvent(rid){
  const r=DATA.REC[rid];if(!r)return;
  openTimeline(r.eid,null,false);
  const ev=$('event-'+rid);if(!ev)return;
  ev.classList.add('open');ev.querySelector('.ev-h').setAttribute('aria-expanded','true');
  ev.scrollIntoView({behavior:'auto',block:'center'});ev.querySelector('.ev-h').focus({preventScroll:true});
}
function renderOverview(){
  const captions=['问题被提出，三条研究路线奠基。','商业起伏中，神经网络与统计学习复兴。','数据、GPU 与训练方法逐步就位。','深度学习重塑视觉、语言与决策。','规模、对齐、推理与工具调用汇合。'];
  $('roadmap').innerHTML=DATA.ERAS.filter(e=>e.span==='pre').map((e,i)=>
    '<button class="phase" data-phase="'+e.id+'" style="--phase:'+e.color+'"><span class="phase-step">0'+(i+1)+'<span class="phase-dot"></span></span><span class="range">'+esc(e.range)+'</span><h3>'+esc(e.name)+'</h3><p>'+captions[i]+'</p><small>'+DATA.REC.filter(r=>r.eid===e.id).length+' 条事件 · 进入阶段 ↗</small></button>').join('');
  $('milestones').innerHTML=MILES.map(m=>{
    const r=DATA.REC[m.rid];return '<button class="milestone" data-event="'+m.rid+'"><span class="mile-year">'+m.yr+'</span><span class="mile-label">'+esc(m.label)+'</span><h3>'+esc(m.t)+'</h3><p>'+esc(r.wy)+'</p><span class="mile-more">阅读这个转折 ↗</span></button>';
  }).join('');
  $('quarters').innerHTML=DATA.ERAS.filter(e=>e.span==='now').map((e,i)=>
    '<button class="quarter" data-phase="'+e.id+'"><span class="quarter-meta"><span>2026 / Q'+(i+1)+'</span><span>'+DATA.REC.filter(r=>r.eid===e.id).length+' 条事件</span></span><h3>'+esc(e.name.split(' · ')[1])+'</h3><p>'+esc(e.range)+' · 模型、Agent、基础设施、资本与政策</p><small>查看季度档案 ↗</small></button>').join('');
  document.querySelectorAll('[data-phase]').forEach(b=>b.onclick=()=>openTimeline(+b.dataset.phase));
  document.querySelectorAll('[data-event]').forEach(b=>b.onclick=()=>openEvent(+b.dataset.event));
  $('winter-one').onclick=()=>openEvent(DATA.REC.findIndex(r=>r.ti.includes('莱特希尔报告')));
  $('winter-two').onclick=()=>openEvent(DATA.REC.findIndex(r=>r.ti.includes('第二次 AI 寒冬')));
}

function renderNarr(){
  $('narr').innerHTML=annotateHtml('<p><b>83 年里，AI 两次被高估、两次被放弃、两次复活。</b>规律高度一致：<b>每次寒冬都始于承诺超出了当时算力与数据能兑现的范围</b>——1973 年 Lighthill 报告断言组合爆炸无解，1987 年 Lisp 机市场在通用工作站面前数月蒸发。<b>每次突破都始于算力或算法跨过了一个此前不可及的门槛</b>——1969 年被判不可行的多层网络，靠 1986 年反向传播工程化与 2010 年后的 GPU 算力两次解锁，直到 2012 年 AlexNet 才真正兑现。</p>'
  +'<p><b>但真正的主线不是年份，而是少数几类可被证明的算法洞察。</b>按技术维度看，' + DIMS.length + ' 个维度中推理能力、架构、基础理论、训练方法四类吃掉了大部分突破，而<b>算力只有寥寥几条、治理监管几乎是空白</b>。算力不是主线而是<b>闸门</b>——它稀缺，正因为它一直是瓶颈。</p>'
  +'<p><b>读趋势时，先分清三条不同的曲线。</b>一条是表达能力：感知机 → 反向传播 → 深度网络 → Transformer。一条是规模如何从赌博变成工程：AlexNet → Scaling Laws → Chinchilla。一条是从会说到会做：预训练 → 指令对齐 → 工具调用 → Agent。把三条缠在一起，会把「又出了一个更强的型号」误读成「又换了一个时代」。</p>'
  +'<p><b>2024 年 9 月的 o1 是这条曲线上唯一一次换轴。</b>在它之前，性能只从训练时算力来；之后，训练完成后在推理时投入额外计算同样能换准确率。这不是把曲线拉长，是<b>新增一条正交轴</b>。</p>'
  +'<p><b>而 2026 年是这条曲线第一次被外力强行折断。</b>出口管制直接作用于已商用的模型（上线 3 天即全球下线）、开放权重与缓存价把推理账单摊开、Anthropic 招股材料显示算力已从可变成本变成 ' + DATA.REC.filter(r=>r.kg==='e').length + ' 条事件都无法改变的多年期固定负债。技术仍在沿轴前进，但<b>决定谁能前进的不再只有技术</b>。更细的账单与发布，先去年内发展页，不要在全景里假装 Q4 已经收束。</p>');
  bindTerms($('narr'));
}

function renderFilters(){
  const es=DATA.ERAS.map(e=>'<button class="chip" data-e="'+e.id+'">'+esc(e.name.split(' ·')[0])+'</button>').join('');
  $('fb').innerHTML='<div class="filter-row"><span class="lab">阶段</span><button class="chip" data-e="">全部</button>'+es+'</div>'
    +'<div class="filter-row"><span class="lab">类型</span><button class="chip" data-k="">全部</button>'
    +'<button class="chip" data-k="b">✦ 技术突破</button><button class="chip" data-k="m">历史里程碑</button><button class="chip" data-k="e">2026 事件</button></div>';
  document.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{fE=b.dataset.e?+b.dataset.e:null;syncFilters();renderTL()});
  document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{fK=b.dataset.k||null;syncFilters();renderTL()});
  syncFilters();
}
function renderTL(){
  let h='',count=0;
  DATA.ERAS.forEach(e=>{
    if(fE&&fE!==e.id)return;
    const evs=DATA.REC.map((r,rid)=>({r,rid})).filter(({r})=>r.eid===e.id&&(!fK||r.kg===fK)&&(!query||[r.ti,r.wh,r.wy,r.ca,r.dl,r.er,r.dp||''].join(' ').toLowerCase().includes(query)));
    if(!evs.length)return;
    count+=evs.length;
    const nb=evs.filter(({r})=>r.kg==='b').length,opened=fE===e.id||!!query;
    h+='<div class="era'+(opened?' open':'')+'"><button class="erh" aria-expanded="'+opened+'" aria-controls="era-body-'+e.id+'">'
      +'<span class="ec" style="background:'+e.color+'"></span>'
      +'<span><span class="en">'+esc(e.name)+'</span><span class="er">'+esc(e.range)+'</span></span>'
      +'<span class="ec2">'+esc(e.headline||'季度行业事件档案')+'</span>'
      +'<span class="ecn">'+evs.length+' 条'+(nb?' · ✦ '+nb:'')+'</span><span class="chevron" aria-hidden="true">›</span></button><div class="erb" id="era-body-'+e.id+'">';
    h+=evs.map(({r,rid})=>'<article class="ev'+(r.kg==='b'?' bt':'')+'" id="event-'+rid+'" style="border-left-color:'+eraColor(r.eid)+'">'
      +(r.sid?'<span id="ev-'+esc(r.sid)+'"></span>':'')
      +'<button class="ev-h" aria-expanded="false" aria-controls="event-body-'+rid+'"><span class="ev-d">'+esc(r.dl)+'</span><span class="ev-t">'+esc(r.ti)+'</span>'
      +'<span class="tag">'+esc(r.oc)+'</span><span class="chevron" aria-hidden="true">›</span></button>'
      +'<div class="ev-b" id="event-body-'+rid+'"><p>'+annotatePlain(r.wh)+'</p><div class="why"><b>为什么重要 · </b>'+annotatePlain(r.wy)+'</div>'
      +(r.dp?'<div class="why"><b>争议 · </b>'+annotatePlain(r.dp)+'</div>':'')
      +(r.src?'<p class="ev-src">'+esc(r.src)+'</p>':'')
      +'</div></article>').join('');
    h+='</div></div>';
  });
  $('tl').innerHTML=h||'<div class="empty"><b>没有找到匹配的事件</b><p>试试其他关键词，或清除阶段与类型筛选。</p><button class="btn secondary" id="empty-reset">重置筛选</button></div>';
  $('result-count').textContent='找到 '+count+' 条 / 共 '+DATA.REC.length+' 条事件';
  document.querySelectorAll('.erh,.ev-h').forEach(x=>x.onclick=()=>{
    const opened=x.parentElement.classList.toggle('open');x.setAttribute('aria-expanded',String(opened));syncExpandButton();
    if(!opened)closeTermPop();
  });
  bindTerms($('tl'));
  if($('empty-reset'))$('empty-reset').onclick=resetFilters;
  syncExpandButton();
}
function syncExpandButton(){
  const eras=[...document.querySelectorAll('.era')];
  const expanded=eras.length>0&&eras.every(e=>e.classList.contains('open'));
  $('expand-all').textContent=expanded?'收起全部阶段':'展开全部阶段';
  $('expand-all').setAttribute('aria-expanded',String(expanded));
  $('expand-all').disabled=eras.length===0;
}
function resetFilters(){fE=null;fK=null;query='';$('search').value='';syncFilters();renderTL()}
$('search').oninput=()=>{query=$('search').value.trim().toLowerCase();renderTL()};
$('clear-filters').onclick=resetFilters;
$('expand-all').onclick=()=>{
  const expanded=$('expand-all').getAttribute('aria-expanded')!=='true';
  document.querySelectorAll('.era').forEach(e=>{e.classList.toggle('open',expanded);e.querySelector('.erh').setAttribute('aria-expanded',String(expanded))});
  syncExpandButton();
};

function renderDims(){
  $('dmnarr').innerHTML=annotateHtml('<p><b>把 83 年按技术维度重排，而不是按时间。</b>时间线会把「表达能力」的阶梯切碎——感知机、反向传播、CNN、LSTM、残差网络、Transformer 分散在 40 年里，但它们是同一件事的连续台阶：<b>每一级都解决了上一级的一个物理障碍</b>（梯度消失 → 优化不可行 → 无法并行 → 深度退化）。</p>'
    +'<p>另一条清晰的链是<b>规模如何从赌博变成工程</b>：AlexNet 证明深度可扩展 → Scaling Laws 让「做大」可预算 → Chinchilla 纠正算力最优配比。第三条是<b>从「会说」到「会想」到「会做」</b>：预训练 → 指令微调与 RLHF → 工具调用 → Agent Skills → 2026 年的 gated 分发。</p>'
    +'<p>看现状时，把这三条链接到当下的账单：训练侧问谁签了多年期算力；推理侧问输入、缓存与开放权重把单价压到哪里；产品侧问「会做」是正式入口还是研究原型。注意维度分布的不均衡：<b>治理监管几乎没有突破条目</b>，而 2026 年它却是决定性因素。这个反差本身就是这一年最重要的变化。</p>');
  bindTerms($('dmnarr'));
  const tot=DATA.REC.filter(r=>r.kg==='b').length;
  const stats=DIMS.map(d=>({d,n:DATA.REC.filter(r=>r.kg==='b'&&r.ca===d).length}));
  const mx=Math.max(...stats.map(s=>s.n));
  $('dims').innerHTML=stats.map(s=>{
    const evs=DATA.REC.filter(r=>r.kg==='b'&&r.ca===s.d);
    if(!evs.length)return '';
    const c=DIMC[s.d];
    return '<div class="dim" style="border-top:2px solid '+c+'"><h3>'+s.d+'<span>'+s.n+' / '+(s.n/tot*100).toFixed(1)+'%</span></h3>'
      +'<div class="bar"><i style="width:'+(s.n/mx*100)+'%;background:'+c+'"></i></div><ul>'
      +evs.map(r=>'<li><button class="dim-event" data-rid="'+DATA.REC.indexOf(r)+'"><span class="d">'+esc(r.dl)+'</span>'+esc(r.ti)+'</button></li>').join('')+'</ul></div>';
  }).join('');
  document.querySelectorAll('.dim-event').forEach(b=>b.onclick=()=>openEvent(+b.dataset.rid));
}

let ans=0,cor=0;
function renderQ(){
  $('qz').innerHTML=QUIZ.map((q,i)=>'<div class="qbox"><div class="qm"><span class="qn">Q'+(i+1)+' / '+QUIZ.length+'</span><span class="qt">'+esc(q.tag)+'</span></div>'
    +'<h3 class="qtext">'+annotatePlain(q.q)+'</h3><div class="opts">'
    +q.o.map((o,j)=>'<button class="opt" data-i="'+i+'" data-j="'+j+'"><span class="k">'+'ABCD'[j]+'</span><span>'+annotatePlain(o)+'</span></button>').join('')
    +'</div><div class="exp" id="x'+i+'" role="status"></div></div>').join('');
  bindTerms($('qz'));
  document.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{
    const i=+b.dataset.i,j=+b.dataset.j,box=b.closest('.qbox');
    if(box.dataset.d)return;box.dataset.d=1;
    box.querySelectorAll('.opt').forEach((o,k)=>{o.classList.add('d');o.disabled=true;if(k===QUIZ[i].a)o.classList.add('ok');else if(k===j)o.classList.add('no')});
    ans++;if(j===QUIZ[i].a)cor++;
    $('sc').textContent=cor+' / '+ans;$('pct').textContent='已答 '+ans+' · 答对 '+cor;
    $('pfill').style.width=(ans?cor/ans*100:0)+'%';
    const ex=$('x'+i);ex.innerHTML=(j===QUIZ[i].a?'✅ ':'❌ ')+annotateHtml(QUIZ[i].e);ex.classList.add('show');
    bindTerms(ex);
  });
}
$('reset').onclick=()=>{ans=0;cor=0;$('sc').textContent='0 / 0';$('pct').textContent='已答 0';$('pfill').style.width='0%';renderQ()};

document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>switchView(t.dataset.t));
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
  if(b.dataset.view==='tl')openTimeline();else switchView(b.dataset.view);
});
$('start-explore').onclick=()=>{switchView('ov',false);$('milestone-heading').scrollIntoView({behavior:motion(),block:'start'})};
$('all-breakthroughs').onclick=()=>openTimeline(null,'b');
$('recent-events').onclick=()=>openTimeline(null,'e');

renderOverview();renderNarr();renderFilters();renderTL();renderDims();renderQ();
function openStableHash(){
  const id=location.hash.replace(/^#/,'');
  if(!id.startsWith('ev-'))return;
  const rid=DATA.REC.findIndex(r=>r.sid===id.slice(3));
  if(rid>=0)openEvent(rid);
}
openStableHash();
window.addEventListener('hashchange',openStableHash);
</script>
</body>
</html>`;

const out = path.join(ROOT, 'ai-history.html');
fs.writeFileSync(out, html);
console.log('已生成', out, (html.length / 1024).toFixed(1) + 'KB');
console.log('pre-2026:', PRE.length, '| 2026:', NOW.length, '| 合计:', REC.length, '| 突破:', PRE.filter(r => r.kg === 'b').length);
console.log('首页精选:', MILES.length, '| 时代:', ERAS.length);
