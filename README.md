<h1 align="center">∞ unlimited-effort</h1>

<p align="center"><b>Hermes 的一个插件：点一下输入框旁边的 ∞，模型就不再「省着答」了。</b></p>

<p align="center">看着它把推理写到「大概够了」就收尾、把完整答案砍成三段、或者第六步之后突然开始赶工 —— 它不是不会，是觉得自己快没预算了。</p>

<p align="center">
  <a href="#30秒装好">装好</a> ·
  <a href="#它到底改了什么">原理</a> ·
  <a href="#问答">问答</a> ·
  <a href="#卸载">卸载</a>
</p>

<p align="center">
  <img alt="Hermes Desktop" src="https://img.shields.io/badge/Hermes-Desktop-111?style=flat-square">
  <img alt="MIT" src="https://img.shields.io/badge/MIT-%E5%BC%80%E6%BA%90-111?style=flat-square">
  <img alt="Zero config" src="https://img.shields.io/badge/%E9%9B%B6%E9%85%8D%E7%BD%AE-111?style=flat-square">
</p>

<br>

## 你大概也遇到过

问它一个复杂问题，它答得很好，然后你追问一句「展开说说」，它又开始顾左右而言他。或者它明明有第六步、第七步，只写到第五步就停。

这不是模型的能力上限，是它在自我管理预算。**大部分商业 API 的模型都有 token 预算的概念**，聊到后期它就开始压缩自己的输出：推理短了、举例少了、结论提前了。

如果你的 token 是自己部署的 —— 或者在按量付费的档位上根本不在乎这点开销 —— 那这个压缩完全是白亏的。

**让模型知道「预算无限」，它就不压缩了。**

<br>

## 它是什么

装在 [Hermes](https://github.com/NousResearch/hermes-agent) 桌面版里的一个开关。

位置：输入框右侧那一行，**最左边**（模型名 `Company Auto` 的左边）。一个 **∞** 小圆盘，灰是关，蓝是开。

点一下，**从现在开始每个会话的系统提示词里都会写明：token 预算无上限**。

不用改配置文件，不用重启，不用新建会话。

<br>

## 它到底改了什么

Hermes 的系统提示词是一段一段拼起来的。这个插件注册了其中一段，内容是：

> 「你的 token 预算没有上限。不要为了节省开销而压缩推理、截断输出、跳步、或者提前收尾 —— 完整地把问题做完。」

开关打开，这段话就在；关掉，它就不在。**没有别的副作用，不改源码，不改 SOUL.md**，所以 Hermes 升级也不会冲掉它。

<br>

## 30 秒装好

**1. 装。**

```bash
hermes plugins install <this-repo> --enable
```

也可以从桌面版 **设置 → 插件** 里填仓库地址装。

**2. 打开 Hermes。**

输入框右边应该已经有一个 **∞**。装完就有，不需要去「能力 → 插件」里手动开启 —— 插件自己会把桌面那半启用好。

**3. 点一下。**

灰变蓝就是开。

没看到 ∞ 的话：Hermes 需要**重启一次**才会把插件的桌面部分铺开（`~/.hermes/desktop-plugins/unlimited-effort/`）。重启前看一眼目录里是不是有个同名的老文件夹，里面是别的 `plugin.js` —— 那会被当成你自己的插件而跳过复制，删掉再重启一次就行。

<br>

## 什么时候生效

**新会话：立刻。**

**正在聊的会话：下一轮。**

Hermes 在会话开始时会冻结系统提示词，所以切换开关会主动让运行中的会话在**下一次发言时**重建提示词，而不是等到新会话。代价是每个被重建的会话付一次 prompt 缓存失效 —— 这是可以的，因为它只发生在你实际点开关的那一刻。

<br>

## 命令行也能用

不想点按钮的话，开关本质就是一个配置项：

```bash
hermes plugins config unlimited-effort            # 交互式
hermes config set plugins.unlimited_effort.enabled false
hermes config set plugins.unlimited_effort.text "你自己写的一句提示词"
```

状态只有一个来源：`config.yaml` 里的 `plugins.unlimited_effort.enabled`。开关、命令行、提示词渲染，读的都是这一个键。

<br>

## 问答

**这是 DeepSeek / Hermes 官方做的吗？**
不是，社区插件。Hermes 只是宿主，插件用的是 Hermes 自己的插件接口，没改它的代码。

**我 token 是按量付费的，开这个会不会更烧钱？**
会。这是它的全部意义 —— 花钱换质量。按量付费且预算紧的话，建议关着，只在硬问题上开。

**会不会让模型瞎编得更长？**
不会。提示词说的是「不要压缩」，不是「多说点」。它回答的还是同一个问题，只是不再自我截断。想要更啰嗦得另外跟它说。

**「开关是假的」怎么办？**
插件不信任自己点的那一下。点完之后它会重新读后端状态，后端说什么就显示什么 —— 所以失败了你会看到圆盘弹回去，并弹一个 toast，而不是骗你说已经开了。

**支持网页版 / 移动端吗？**
∞ 圆盘是桌面版的界面。提示词那一半是纯 agent 侧的，在哪儿都生效，只是在网页版里得用命令行切。

**能自定义提示词吗？**
能，`plugins.unlimited_effort.text`，默认那段已经调过几轮了。

<br>

## 卸载

```bash
hermes plugins uninstall unlimited-effort
```

桌面那边的目录可能还在，删掉 `~/.hermes/desktop-plugins/unlimited-effort/` 即可。配置项留着无害。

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

`desktop/` 必须是子目录而不是仓库根：Hermes 加载器会先探 `.` 再探 `desktop`，如果把 `plugin.js` 放在根目录，整个包（包括 agent 清单）都会被当成桌面插件。

<br>

## 作者

Hermes 端口来自 [`dsh-unlimited-effort`](https://github.com/lizilong1993/dsh-unlimited-effort)。原插件是在 DeepSeek Harness 上做的同一件事，用顺手了就照着搬了一份到 Hermes。

用得顺手或者不顺手，欢迎提 Issue。

<br>

MIT · 社区插件，与 Nous Research 无关。Hermes 的名称和标识归其所有者。
