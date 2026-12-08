<h1 align="center">∞ unlimited-effort</h1>

<p align="center"><b>Hermes 的一个插件：点一下输入框旁边的 ∞，模型就不再「省着用预算」了。</b></p>

<p align="center">`dsh-unlimited-effort` 的 Hermes 端口。同一件事，搬到 Hermes 的插件接口上。</p>

<p align="center">
  <a href="#30秒装好">装好</a> ·
  <a href="#它到底改了什么">原理</a> ·
  <a href="#什么时候生效">生效时机</a> ·
  <a href="#问答">问答</a>
</p>

<p align="center">
  <img alt="Hermes Desktop" src="https://img.shields.io/badge/Hermes-Desktop-111?style=flat-square">
  <img alt="MIT" src="https://img.shields.io/badge/MIT-%E5%BC%80%E6%BA%90-111?style=flat-square">
  <img alt="Zero config" src="https://img.shields.io/badge/%E9%9B%B6%E9%85%8D%E7%BD%AE-111?style=flat-square">
</p>

<br>

## 它解决的是一件很小的事

问一个复杂问题，答得不错。追问一句「展开说说」，它开始绕。明明有第六步第七步，写到第五步就收。

不是能力到头了，是它在**自我管理预算**。模型会估计自己还剩多少 token，然后提前压缩：推理变短、例子变少、结论提前、事做到一半开始赶工。

对普通闲聊这没问题。但**你在让 agent 干活、或者在验证一段逻辑的时候，这个压缩纯属白亏**：

- 验证时要的是完整的分支覆盖，不是「大概对了」
- 跑任务时要的是该调接口就调，不是留一半额度给下一轮
- 看模型到底能做到什么程度时，你要的是它**慢慢想、细节变多、思考时间拉长**

这个插件让模型知道：**预算没有上限，别省**。

<br>

## 它是什么

装在 [Hermes](https://github.com/NousResearch/hermes-agent) 桌面版里的一个开关。

位置：输入框右侧那一行，**最左边**（模型名 `Company Auto` 的左边）。一个 **∞** 小圆盘 —— 灰是关，蓝是开。

点一下，从现在起每个会话的系统提示词里都会写明：token 预算无上限。

不用改配置、不用重启、不用新建会话。

<br>

## 它到底改了什么

Hermes 的系统提示词是按段拼起来的。这个插件注册了其中一段：

> 你的 token 预算没有上限。不要为了节省开销而压缩推理、截断输出、跳步、或提前收尾 —— 把问题完整做完。

开着就在，关掉就不在。**不改源码，不改 SOUL.md，不碰别的提示词**，所以 Hermes 升级不会冲掉它。

<br>

## 30 秒装好

**1. 装。**

```bash
hermes plugins install https://github.com/starcooler/deepseek-unlimited-effort-for-hermes --enable
```

也可以在桌面版 **设置 → 插件** 里填仓库地址。

**2. 打开 Hermes。**

输入框右边应该已经有 **∞** 了。装完就有，不用去「能力 → 插件」里手动开启 —— 插件自己会把桌面那半启用好。

**3. 点一下。** 灰变蓝就是开。

> 没看到 ∞：Hermes 要**重启一次**才会铺开桌面部分（`~/.hermes/desktop-plugins/unlimited-effort/`）。重启前看一眼有没有同名老文件夹，里面是别的 `plugin.js` —— 会被当成你自己的插件跳过，删掉重启一次。

<br>

## 什么时候生效

**新会话：立刻。正在聊的会话：下一轮。**

Hermes 在会话开始时冻结系统提示词。切开关会让运行中的会话在**下一次发言时**重建提示词，而不是等新会话。代价是每个重建的会话付一次 prompt 缓存失效 —— 只在真正点开关那一刻发生，值得。

<br>

## 命令行也行

开关本质就是一个配置项：

```bash
hermes plugins config unlimited-effort            # 交互式
hermes config set plugins.unlimited_effort.enabled false
hermes config set plugins.unlimited_effort.text "你自己写的一句"
```

状态只有一个来源：`config.yaml` 里 `plugins.unlimited_effort.enabled`。界面开关、命令行、提示词渲染读的都是这一个键。

<br>

## 问答

**这是 Hermes 官方做的吗？**
不是，社区插件。用的是 Hermes 自己的插件接口，没改宿主代码。原始创意来自 [`dsh-unlimited-effort`](https://github.com/lizilong1993/dsh-unlimited-effort)，那个装在 DeepSeek Harness 上，这里是把同一件事搬过来。

**平时聊天要不要开着？**
不必。它是给「需要模型把活干完」的场景用的：验证、跑任务、看能力上限。日常闲聊开着只是费钱。

**开了会不会更烧钱？**
会。这就是它的全部设计意图 —— **用开销换完整度**。

**会不会让它瞎编得更长？**
不会。提示词说的是「别压缩」，不是「多说点」。回答的还是同一个问题，只是不再自我截断。想要更啰嗦得另外交代。

**「开关是假的」怎么办？**
插件不信任自己点的那一下。点完会重读后端状态，后端说什么就显示什么。失败了你会看到圆盘弹回并弹 toast，而不是骗你说已开。

**网页版 / 移动端能用吗？**
∞ 圆盘是桌面版界面。提示词那半是纯 agent 侧的，到处生效，网页版用命令行切。

<br>

## 卸载

```bash
hermes plugins uninstall unlimited-effort
```

桌面目录可能留着，删 `~/.hermes/desktop-plugins/unlimited-effort/` 就行。配置项留着无害。

<br>

## 里面有什么

```
plugin.yaml                  agent 侧清单（config_keys + config_schema）
__init__.py                  那段系统提示词
dashboard/
  manifest.json              dashboard 侧清单
  plugin_api.py              /state 和 /toggle
desktop/                     桌面侧，启动时铺进 desktop-plugins/
  plugin.js
  plugin.json
```

`desktop/` 必须是子目录，不能放仓库根：Hermes 加载器先探 `.` 再探 `desktop`，放根目录的话整个包（含 agent 清单）都会被当成桌面插件。

<br>

## 作者

[**Michael ZHANG**](https://github.com/starcooler)（GitHub：`starcooler`）——Hermes 端口由我做，有问题直接提 Issue 或者找我。

原始创意来自 [**lizilong1993**](https://github.com/lizilong1993) 的 [`dsh-unlimited-effort`](https://github.com/lizilong1993/dsh-unlimited-effort)。原插件是给 DeepSeek Harness 做的，思路和默认提示词都出自那里；这个仓库只是把它搬到 Hermes 的插件接口上，功劳归原作者。

<br>

MIT · 社区插件，与 Nous Research 无关。Hermes 的名称和标识归其所有者。
