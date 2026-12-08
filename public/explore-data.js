// Editorial selections: descriptions explain use cases, not verified compatibility.
const repo = (name, note) => ({name, note});
export const selectionCriteria = {
  nas:'按家庭存储的四项任务选项目：手机照片归档、影音播放、文件共享和独立备份。',
  knowledge:'覆盖从记笔记、建立关联到收集文献和网页的过程，每个工具负责一个环节。',
  ai:'覆盖本地模型运行、对话、应用编排和文档检索，可按需求单独选用。',
  website:'按博客、内容站、文档站与服务器部署四种需求选项目。',
  'ai-video':'按视频生成、现有图像模型的动画扩展和生成流程编排选项目。',
  'reverse-engineering':'覆盖二进制、Android 字节码、文件格式和 AI 辅助阅读，适合对照自有程序的源码与编译产物。',
  'video-editing':'覆盖时间线剪辑与批量转码，分别满足交互编辑和重复处理的需求。',
  'prompt-engineering':'覆盖提示词学习、示例参考、输出评估和提示流程优化。',
  agents:'按状态管理、工具调用和多角色协作挑选框架，便于比较不同的任务组织方式。',
  skills:'选取 Agent Skills 格式规范和面向不同工具的官方示例，方便查看技能如何编写与组织。',
  software:'围绕截图、文件整理、媒体播放、阅读、笔记和设备间传输挑选日常应用。',
  utilities:'选取输入和输出明确的工具，覆盖接口调试、数据库查看、文件比较和数据处理。',
  team:'覆盖任务跟进、即时沟通、团队文档和白板协作。',
  devops:'覆盖服务可用性、主机指标、集中日志和 HTTPS 入口四项维护任务。',
  creative:'按绘画、剪辑、录音与格式转换选项目，覆盖常见创作步骤。',
  privacy:'从密码、RSS、文件同步和下载中各选一个有明确用途的工具。',
  notes:'选取适合管理自己笔记数据的工具，涵盖导入导出、本地记录与自托管等不同需求。',
  cli:'围绕终端里的四个常见动作挑选工具：查内容、找文件、筛结果和读文件。',
  design:'按草图、交互原型、组件预览与图标素材挑选工具。',
  'local-ai':'从模型管理、推理、网页对话与桌面体验四个角度挑选入门项目。',
  learning:'选取路线图、交互练习、课程计划和可阅读的算法实现，方便按学习阶段选用。',
  selfhost:'选取用途明确的个人服务和备份工具，适合逐步练习部署、检查运行状态和恢复数据。'
};
export const topics = [
  {id:'nas',title:'搭建家庭 NAS',description:'把照片、影音、文件和备份放回自己的设备。',accent:'150',groups:[
    ['照片与影音',[repo('immich-app/immich','自托管照片与视频管理，可从移动端备份开始评估。'),repo('jellyfin/jellyfin','组织家庭影音库，为多种设备提供媒体访问。')]],
    ['文件与备份',[repo('nextcloud/server','集中管理文件，评估共享与协作需求。'),repo('restic/restic','为重要数据建立独立备份；备份之后还需验证恢复。')]]]},
  {id:'knowledge',title:'建立个人知识库',description:'从捕捉想法到整理资料，建立可长期维护的知识系统。',accent:'210',groups:[
    ['记录与整理',[repo('laurent22/joplin','记录笔记与待办，选型时关注导入导出。'),repo('logseq/logseq','以大纲与关联组织知识，先用少量内容试用。')]],
    ['资料与书签',[repo('zotero/zotero','管理文献与引用，适合研究资料整理。'),repo('hoarder-app/hoarder','集中收藏网页与资料，部署前阅读当前项目说明。')]]]},
  {id:'ai',title:'搭建本地 AI 工作台',description:'把模型运行、对话和知识检索串成一个工作流。',accent:'270',groups:[
    ['运行与对话',[repo('ollama/ollama','本地运行模型，先检查设备内存和模型许可。'),repo('open-webui/open-webui','为模型服务提供交互界面，需核对接口配置。')]],
    ['应用与检索',[repo('langgenius/dify','组织 AI 应用工作流。'),repo('infiniflow/ragflow','评估文档解析与检索增强场景。')]]]},
  {id:'website',title:'个人网站',description:'从内容、页面到部署，找到适合自己的发布方式。',accent:'35',groups:[
    ['博客与站点',[repo('gohugoio/hugo','以内容文件生成静态网站。'),repo('withastro/astro','用组件构建内容站点，按需要增加交互。')]],
    ['文档与部署',[repo('vuejs/vitepress','组织产品文档和技术笔记。'),repo('coollabsio/coolify','在自己的服务器部署应用，先核对运行环境。')]]]},
  {id:'team',title:'组织小团队协作',description:'围绕任务、沟通、文档，组合轻量的团队工具。',accent:'185',groups:[
    ['任务与沟通',[repo('makeplane/plane','管理项目和任务，先确定团队需要的工作流。'),repo('mattermost/mattermost','搭建团队沟通渠道。')]],
    ['知识与白板',[repo('outline/outline','维护团队知识，部署前检查许可与认证要求。'),repo('excalidraw/excalidraw','通过草图与白板讨论设计。')]]]},
  {id:'devops',title:'维护个人服务器',description:'先看状态，再看日志，逐步建立维护习惯。',accent:'15',groups:[
    ['监控与诊断',[repo('louislam/uptime-kuma','检查服务可用性，配置通知前先试验告警。'),repo('netdata/netdata','观察主机与应用运行指标。')]],
    ['日志与入口',[repo('grafana/loki','集中整理日志，按数据量评估存储。'),repo('caddyserver/caddy','组织服务入口和 HTTPS。')]]]},
  {id:'creative',title:'打造创作工作室',description:'整理绘画、视频和声音的创作工具。',accent:'315',groups:[
    ['图像与视频',[repo('krita/krita','用于数字绘画，先试用常用笔刷和文件格式。'),repo('mltframework/shotcut','剪辑视频，检查素材格式和导出需求。')]],
    ['声音与转换',[repo('audacity/audacity','录制与编辑音频。'),repo('FFmpeg/FFmpeg','处理音视频格式和自动化转换。')]]]},
  {id:'privacy',title:'管理个人数字生活',description:'密码、订阅和文件同步，寻找可掌控的数据工具。',accent:'100',groups:[
    ['密码与订阅',[repo('keepassxreboot/keepassxc','在本地管理密码库，建立安全备份习惯。'),repo('FreshRSS/FreshRSS','集中阅读 RSS 订阅。')]],
    ['同步与下载',[repo('syncthing/syncthing','在自己的设备间同步文件；同步不能代替备份。'),repo('aria2/aria2','通过命令行管理下载任务。')]]]},
  {id:'ai-video',title:'AI 视频',description:'从文字或图片生成短片，也可以搭建可复用的生成流程。',accent:'285',groups:[
    ['视频生成',[
      repo('Wan-Video/Wan2.1','适合了解文字和图片生成视频的模型与显存要求。'),
      repo('zai-org/CogVideo','提供 CogVideoX 模型与推理示例，便于比较文字和图像输入的效果。')]],
    ['动画与流程',[
      repo('guoyww/AnimateDiff','为兼容的图像生成模型增加动画能力，适合探索短片制作。'),
      repo('Comfy-Org/ComfyUI','通过节点连接模型、输入和输出，便于保存和调整生成流程。')]]]},
  {id:'reverse-engineering',title:'逆向工程',description:'用静态分析工具理解自己编译的程序和字节码。',accent:'205',groups:[
    ['本地二进制分析',[
      repo('NationalSecurityAgency/ghidra','在图形界面中对照反汇编和反编译结果，观察编译前后的结构差异。'),
      repo('radareorg/radare2','提供命令行视图，用于查看文件结构与指令。')]],
    ['Android 字节码',[
      repo('skylot/jadx','将 DEX 反编译为便于阅读的 Java 表示，可对照自己的 Android 示例源码。'),
      repo('JesusFreke/smali','通过汇编表示了解 Android DEX 指令和类结构。')]],
    ['项目概览与文件格式',[
      repo('morluto/rea','REA 项目涵盖从应用行为到原生二进制的分析，适合了解 AI 辅助逆向工具的项目定位。'),
      repo('lief-project/LIEF','通过统一的接口了解 ELF、PE 和 Mach-O 等可执行文件格式。'),
      repo('capstone-engine/capstone','用反汇编库观察不同处理器架构的指令表示。')]]]},
  {id:'video-editing',title:'视频剪辑',description:'从时间线剪辑、字幕和调色，到批量转码和导出。',accent:'12',groups:[
    ['桌面剪辑',[
      repo('KDE/kdenlive','适合有多轨时间线、字幕和代理剪辑需求的视频项目。'),
      repo('mltframework/shotcut','支持跨平台桌面剪辑，可从片段拼接和基础滤镜开始。'),
      repo('olive-editor/olive','适合了解非线性剪辑与节点式合成的工作方式，使用前可查看当前发布状态。')]],
    ['转换与导出',[
      repo('FFmpeg/FFmpeg','通过命令行处理转码、缩放和批量导出。')]]]},
  {id:'prompt-engineering',title:'提示词工程',description:'学习如何写提示词，用样本和评估指标比较输出。',accent:'54',groups:[
    ['学习与示例',[
      repo('dair-ai/Prompt-Engineering-Guide','汇集教程、论文和示例，适合了解常见提示方法。'),
      repo('f/prompts.chat','提供社区提示词示例，可以按自己的任务改写并验证。')]],
    ['评估与优化',[
      repo('promptfoo/promptfoo','用固定样本和断言比较提示版本的输出，检查改动是否引入回归。'),
      repo('stanfordnlp/dspy','用明确的评估指标优化语言模型流程，适合有样本数据的任务。')]]]},
  {id:'agents',title:'Agent',description:'构建能调用工具、跟踪任务状态和分工协作的 AI 应用。',accent:'263',groups:[
    ['状态与工具调用',[
      repo('langchain-ai/langgraph','用图组织任务步骤与状态，适合需要中途暂停或人工确认的流程。'),
      repo('huggingface/smolagents','用较少的代码探索 Agent 如何调用工具完成任务。')]],
    ['多角色协作',[
      repo('microsoft/autogen','提供多 Agent 对话和任务协作的框架。'),
      repo('crewAIInc/crewAI','以角色和任务组织协作，便于比较不同的分工方式。')]]]},
  {id:'skills',title:'Skills',description:'学习如何把常用流程写成 Agent 可以加载的技能。',accent:'155',groups:[
    ['格式规范',[
      repo('agentskills/agentskills','提供 Agent Skills 的格式说明，适合了解 SKILL.md 与资源目录的组织方式。')]],
    ['官方技能示例',[
      repo('openai/skills','Codex 官方技能目录，用于参考技能说明和资源的编排方式。'),
      repo('anthropics/skills','提供 Anthropic 的技能示例，可查看不同任务如何组织说明和配套文件。'),
      repo('vercel-labs/agent-skills','提供面向前端开发和部署任务的技能示例。')]]]},
  {id:'software',title:'好用的软件',description:'从截图到阅读，挑选日常能用上的开源桌面应用。',accent:'190',groups:[
    ['办公与整理',[
      repo('ShareX/ShareX','适合在 Windows 上截图、标注和录屏，可以把常用操作设成快捷键。'),
      repo('files-community/Files','适合在 Windows 上用标签页和分栏浏览、整理文件。')]],
    ['影音与阅读',[
      repo('mpv-player/mpv','适合播放本地音视频和加载字幕，也可通过配置文件调整常用选项。'),
      repo('koreader/koreader','适合在兼容的电子阅读器上阅读 EPUB、PDF 等文档，提供裁边和排版调整。')]]]},
  {id:'utilities',title:'工具推荐',description:'查接口、看数据库、比对文件和处理结构化数据。',accent:'230',groups:[
    ['开发与调试',[
      repo('usebruno/bruno','在本地管理 API 请求集合，可把请求文件和项目一起纳入版本控制。'),
      repo('dbeaver/dbeaver','用图形界面查看数据库结构和运行 SQL，适合在多种数据库之间切换。')]],
    ['文件与数据',[
      repo('WinMerge/winmerge','适合在 Windows 上比较文本文件和文件夹，定位不同版本之间的差异。'),
      repo('jqlang/jq','从命令行筛选、转换和整理 JSON，适合重复处理 API 返回的数据。')]]]}
];
export const collections = [
  {id:'notes',title:'让笔记留在自己手中',description:'围绕本地数据、开放格式与自主部署挑选的笔记工具。',items:[
    repo('laurent22/joplin','关注笔记的导入导出与移动端体验。'),repo('logseq/logseq','适合先体验大纲式记录和双向关联。'),repo('TriliumNext/Trilium','可评估层级笔记和自托管场景。'),repo('siyuan-note/siyuan','关注本地工作空间与数据备份。')]},
  {id:'cli',title:'终端里的效率升级',description:'从文件搜索到代码浏览，用小工具减少重复操作。',items:[
    repo('BurntSushi/ripgrep','快速搜索文本内容。'),repo('sharkdp/fd','更简洁地查找文件。'),repo('junegunn/fzf','在列表中交互式筛选。'),repo('sharkdp/bat','在终端查看带语法高亮的文件。')]},
  {id:'design',title:'从想法到界面',description:'适合原型、白板与组件开发的工具组合。',items:[
    repo('excalidraw/excalidraw','用手绘风格草图讨论思路。'),repo('penpot/penpot','评估协作设计与原型制作。'),repo('storybookjs/storybook','单独开发和审阅界面组件。'),repo('lucide-icons/lucide','为界面提供一致的图标。')]},
  {id:'local-ai',title:'开始体验本地 AI',description:'挑选模型运行、交互和推理相关项目，设备需求需逐一核对。',items:[
    repo('ollama/ollama','管理和运行模型。'),repo('ggml-org/llama.cpp','评估本地模型推理与量化。'),repo('open-webui/open-webui','为本地或远程模型提供对话界面。'),repo('janhq/jan','评估桌面端 AI 使用体验。')]},
  {id:'learning',title:'系统学习开发',description:'学习路线、练习和参考资料，按当前阶段选择。',items:[
    repo('kamranahmedse/developer-roadmap','按方向规划学习路径。'),repo('freeCodeCamp/freeCodeCamp','通过课程与练习建立基础。'),repo('ossu/computer-science','参考系统化计算机科学学习计划。'),repo('TheAlgorithms/Python','阅读算法实现并动手验证。')]},
  {id:'selfhost',title:'自托管入门清单',description:'从几个范围明确的服务开始，熟悉部署、升级与备份。',items:[
    repo('louislam/uptime-kuma','先为服务建立可用性检查。'),repo('FreshRSS/FreshRSS','以订阅阅读服务练习维护。'),repo('filebrowser/filebrowser','评估轻量文件管理。'),repo('restic/restic','建立定期备份与恢复流程。')]}
];

// Extensions cover additional tasks within each existing topic or collection.
const additionalTopicGroups = {
  nas: ['媒体整理与同步', [
    repo('photoprism/photoprism','适合浏览已存放在服务器上的照片，按地点和标签整理。'),
    repo('navidrome/navidrome','为本地音乐库提供网页和兼容客户端播放。'),
    repo('syncthing/syncthing','让多台设备直接同步文件夹，适合存放日常共享资料。')
  ]],
  knowledge: ['检索与排版', [
    repo('siyuan-note/siyuan','用块引用把不同笔记中的内容关联起来。'),
    repo('TriliumNext/Trilium','用树形层级整理长篇资料和持续维护的笔记。'),
    repo('typst/typst','把整理好的资料排版成可分享的 PDF。')
  ]],
  ai: ['推理性能与评估', [
    repo('ggml-org/llama.cpp','评估量化模型在不同硬件上的运行成本。'),
    repo('janhq/jan','提供桌面操作界面，适合直接试用本地模型。'),
    repo('EleutherAI/lm-evaluation-harness','用可重复的基准比较不同模型的表现。')
  ]],
  website: ['作品集与轻量站点', [
    repo('getzola/zola','适合用 Markdown 维护小型博客或内容站。'),
    repo('jekyll/jekyll','可用来搭建与 GitHub Pages 配合的静态博客。'),
    repo('11ty/eleventy','支持多种模板语言，适合把已有内容做成静态站。')
  ]],
  team: ['异步协作', [
    repo('zulip/zulip','按话题组织聊天，方便成员异步补看讨论。'),
    repo('kanboard/kanboard','用轻量看板跟踪待办、进行中和完成的事项。'),
    repo('BookStackApp/BookStack','以书架和章节组织团队手册与常见问题。')
  ]],
  devops: ['看板、指标与容器', [
    repo('grafana/grafana','把常看的运行指标组织成仪表盘。'),
    repo('prometheus/prometheus','采集时间序列指标，适合观察服务状态变化。'),
    repo('amir20/dozzle','在网页中实时查看容器日志，便于排查服务异常。')
  ]],
  creative: ['矢量、三维与版面', [
    repo('inkscape/inkscape','适合编辑 SVG 插图、图标和海报。'),
    repo('blender/blender','覆盖三维建模、动画和渲染。'),
    repo('penpot/penpot','适合多人协作完成界面版面与交互原型。')
  ]],
  privacy: ['离线存储与备份', [
    repo('paperless-ngx/paperless-ngx','归档扫描件，并通过 OCR 查找文档内容。'),
    repo('standardnotes/app','用于个人笔记整理，可进一步核对导出和同步方式。'),
    repo('restic/restic','为重要资料创建可单独恢复的备份快照。')
  ]],
  'ai-video': ['更多模型与推理工具', [
    repo('Tencent-Hunyuan/HunyuanVideo','可比较另一套文本生成视频模型的推理要求。'),
    repo('Lightricks/LTX-Video','适合对照视频生成速度、输出规格与模型需求。'),
    repo('huggingface/diffusers','通过统一的 Python 接口试用支持的视频生成流程。')
  ]],
  'video-editing': ['字幕、转码与无损切片', [
    repo('SubtitleEdit/subtitleedit','对齐字幕时间轴并在多种字幕格式间转换。'),
    repo('HandBrake/HandBrake','用图形界面设置转码预设，适合批量压缩素材。'),
    repo('mifi/lossless-cut','适合快速裁切和提取片段，减少不必要的重新编码。')
  ]],
  'prompt-engineering': ['模板、约束与版本管理', [
    repo('guidance-ai/guidance','适合在生成过程中约束文本结构和可选值。'),
    repo('dottxt-ai/outlines','把结构要求写成约束，便于检查模型输出。'),
    repo('langfuse/langfuse','记录提示词版本和运行记录，便于回溯输出变化。')
  ]],
  agents: ['工具定义与任务编排', [
    repo('pydantic/pydantic-ai','通过类型定义工具参数和输出结构。'),
    repo('openai/openai-agents-python','适合了解工具调用、任务交接和运行记录。'),
    repo('microsoft/semantic-kernel','适合将模型和插件接入已有应用。')
  ]],
  skills: ['更多技能库', [
    repo('huggingface/skills','提供与模型和数据集工作流相关的技能示例。'),
    repo('google-labs-code/stitch-skills','可参考如何把界面设计和前端工作拆成技能步骤。'),
    repo('remotion-dev/skills','可参考如何把代码生成视频的知识整理为技能。')
  ]],
  software: ['记录、同步与自动化', [
    repo('laurent22/joplin','适合日常记笔记和整理待办。'),
    repo('localsend/localsend','在同一局域网内给不同设备传文件。'),
    repo('microsoft/PowerToys','为 Windows 提供窗口布局、批量重命名等工具。')
  ]],
  utilities: ['查找、转换与追踪', [
    repo('BurntSushi/ripgrep','在大量源文件中快速定位文本。'),
    repo('mikefarah/yq','批量读取或修改 YAML 配置。'),
    repo('dandavison/delta','让 Git 差异输出更容易逐行阅读。')
  ]]
};

for (const topic of topics) {
  const group = additionalTopicGroups[topic.id];
  if (group) topic.groups.push(group);
}

const additionalCollectionItems = {
  notes: [
    repo('AppFlowy-IO/AppFlowy','适合评估块编辑与多种页面组织方式。'),
    repo('Zettlr/Zettlr','围绕本地 Markdown 文件写作，适合长期维护可移植的笔记。'),
    repo('foambubble/foam','在 VS Code 中以 Markdown 文件和链接组织笔记。')
  ],
  cli: [
    repo('eza-community/eza','用更容易扫读的视图列出目录和 Git 状态。'),
    repo('dandavison/delta','在终端中更清晰地查看 Git 差异。'),
    repo('ajeetdsouza/zoxide','根据访问历史更快地跳转到常用目录。')
  ],
  design: [
    repo('tldraw/tldraw','可用于评估网页白板与自定义画布交互。'),
    repo('tabler/tabler-icons','为界面原型提供一致的线性图标。'),
    repo('mermaid-js/mermaid','以文本生成流程图，方便把设计讨论放进版本控制。')
  ],
  'local-ai': [
    repo('lmstudio-ai/lmstudio-js','通过 JavaScript 调用本地模型服务。'),
    repo('ml-explore/mlx-lm','适合在 Apple Silicon 上试用本地模型推理。'),
    repo('huggingface/text-generation-inference','用服务方式提供模型推理，适合评估多人或应用调用场景。')
  ],
  learning: [
    repo('trekhleb/javascript-algorithms','对照 JavaScript 实现学习数据结构和算法。'),
    repo('exercism/javascript','按难度和主题练习 JavaScript，适合学习后检验掌握情况。'),
    repo('TheOdinProject/curriculum','以实际 Web 项目串联前端和后端知识。')
  ],
  selfhost: [
    repo('caddyserver/caddy','从 HTTPS 和反向代理开始练习服务入口配置。'),
    repo('linkding/linkding','用书签管理练习轻量应用的部署和数据保留。'),
    repo('amir20/dozzle','用网页查看容器日志，便于定位部署和升级问题。')
  ]
};

for (const collection of collections) {
  collection.items.push(...additionalCollectionItems[collection.id]);
}

Object.assign(selectionCriteria, {
  'data-workflows':'按清洗、查询和展示拆分数据工作，适合从本地文件开始建立可重复的流程。',
  'reading-room':'覆盖订阅、稍后阅读和馆藏管理，适合把不同来源的资料整理成自己的阅读库。',
  'desktop-productivity':'选取能直接减少日常桌面操作的工具，覆盖快捷启动、文件搜索和批处理。',
  'open-maps':'围绕地理数据查看与制图，覆盖桌面分析、格式转换和网页展示。'
});

topics.push(
  {id:'data-workflows',title:'数据清洗与分析',description:'从表格和 JSON 开始，清洗、查询并展示数据。',accent:'175',groups:[
    ['整理数据',[repo('OpenRefine/OpenRefine','合并拼写不一致的分类，清理杂乱表格。'),repo('jqlang/jq','筛选 JSON 中需要的字段。'),repo('pola-rs/polars','用数据帧处理和汇总表格。')]],
    ['查询和展示',[repo('duckdb/duckdb','用 SQL 直接查询本地 CSV 和 Parquet。'),repo('jupyterlab/jupyterlab','将分析步骤和输出放在同一份笔记本。'),repo('vega/vega-lite','描述图表字段与视觉编码，便于复用图表。'),repo('metabase/metabase','将数据库查询做成可共享的仪表盘。')]]]},
  {id:'reading-room',title:'搭建数字阅读室',description:'整理订阅、长文、电子书和研究资料。',accent:'65',groups:[
    ['订阅与文章',[repo('FreshRSS/FreshRSS','集中订阅多个站点。'),repo('miniflux/v2','用简洁界面阅读 RSS 更新。'),repo('wallabag/wallabag','保存网页文章以便稍后阅读。')]],
    ['馆藏与阅读',[repo('kovidgoyal/calibre','整理电子书元数据和格式。'),repo('koreader/koreader','在兼容设备上阅读和调整文档排版。'),repo('zotero/zotero','整理研究文献和引用。'),repo('koodo-reader/koodo-reader','用桌面阅读器整理电子书和批注。')]]]}
);

collections.push(
  {id:'desktop-productivity',title:'桌面效率工具箱',description:'为日常重复操作找一个顺手的工具。',items:[
    repo('microsoft/PowerToys','使用窗口布局和批量重命名。'),repo('Flow-Launcher/Flow.Launcher','从键盘打开应用和文件。'),
    repo('hluk/CopyQ','检索和复用剪贴板历史。'),repo('ShareX/ShareX','截图后直接标注。'),repo('localsend/localsend','在局域网内传文件。'),
    repo('AutoHotkey/AutoHotkey','在 Windows 上自定义快捷键。'),repo('marticliment/UniGetUI','通过图形界面管理软件包。')]},
  {id:'open-maps',title:'开源地图工具箱',description:'从处理空间数据到发布交互地图。',items:[
    repo('qgis/QGIS','用桌面界面浏览和编辑地理数据。'),repo('OSGeo/gdal','在多种地理数据格式之间转换。'),
    repo('geopandas/geopandas','在 Python 中整理和连接空间数据。'),repo('Leaflet/Leaflet','在网页上展示图层和标记。'),
    repo('maplibre/maplibre-gl-js','在网页上渲染矢量地图。'),repo('visgl/deck.gl','展示大量地理数据并添加交互。'),
    repo('openlayers/openlayers','组合不同来源的地图图层。')]}
);
