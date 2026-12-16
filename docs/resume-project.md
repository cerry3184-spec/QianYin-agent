# PicoAgent — 简历项目经历（完整版）

**PicoAgent — 最小化 TypeScript Coding Agent Runtime** ｜ github.com/cerry3184-spec/QianYin-agent

TypeScript · Node.js · OpenAI-compatible API · JSON Schema · Vitest

- 独立设计并实现轻量级 Coding Agent Runtime，核心为自研多轮 Agent Loop：解析模型输出的工具调用意图、调度工具执行、将结果结构化回填上下文，循环迭代直至产出最终答案；通过最大步数约束防止无限调用。
- 采用"错误即结果（error-as-value）"容错机制：工具执行异常不中断主循环，而是转为结构化错误结果交还模型，由模型自主纠错重试，提升任务鲁棒性。
- 设计 Tool Registry 统一注册与分发机制，工具以 JSON Schema 声明参数契约，由模型按 schema 生成调用参数；实现 read_file / write_file / list_dir / terminal 四类编码工具，覆盖文件读写、目录遍历与受控命令执行。
- 实现工作区安全边界：所有文件路径经 path.resolve 归一化与目录前缀校验，阻断 ../ 越界与绝对路径逃逸；终端工具配置危险命令黑名单、用户交互确认与 cwd 目录锁定三重约束。
- 抽象 Provider 通信层，通过工厂函数与闭包注入实现调度循环与模型通信解耦，支持 OpenAI 兼容接口与环境变量配置，切换模型无需改动核心逻辑。
- 实现基于 JSON 文件的 Session 持久化，启动时加载历史、退出时保存，支持跨进程上下文恢复与多轮对话延续。
- 引入 AbortSignal 取消机制，贯穿请求层与循环层，支持用户中途中断长时间任务。
- 使用 Vitest 编写单元测试覆盖路径边界等安全关键逻辑；通过 TypeScript strict 模式与类型断言保障类型安全。
