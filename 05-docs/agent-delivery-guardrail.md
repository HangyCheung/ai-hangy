# 交付契约与提交门禁

版本：v1.0 · 2026-11-26

## 1. 问题不在描述，在强制力

最近几轮走查反复出问题，根因不是「描述得不够细」。描述、手写、截图、代码片段都是在传递**意图**，
而研发侧 Agent 拿到写权限后，改的是**共享工程**。意图可以理解错，共享工程一旦被改错，
问题就会扩散到别的模块，最后只能靠再走一遍查出来。

三件事叠在一起，造成不可控：

1. 规则是散文。散文没有断言，Agent 读到哪算哪。
2. 公共层没有边界。任何一次「顺手补个变量」都会写进所有人的工程。
3. 验收在事后。走查是唯一发现越界的手段，所以每次都要全量返工。

要解决它，得把规则从「说给人听」变成「跑在机器上的断言」，并且把验收提前到提交之前。

## 2. 四层结构

| 层 | 形式 | 作用 | 谁维护 |
| --- | --- | --- | --- |
| 契约层 | `verify/guardrail.json` | 白名单：允许引用的颜色 / 尺寸 / 字体 / 样式、允许的 drawable / layout、变体清单 | 设计侧出包时生成 |
| 冻结层 | `verify/baseline.json` | 公共组件与公共 token 的文件指纹，改一个字节就报错 | 设计侧出包时生成 |
| 门禁层 | `verify/verify.mjs` | 研发侧提交前必须跑，退出码非 0 不放行 | 随包分发，只读 |
| 修复层 | 校验输出里的 `file:line` + `修复：` | 把「这个不对」变成「改成哪个 token」 | 工具自动给出 |

契约层和冻结层解决「新增非组件库变量」和「改公共组件」，门禁层解决「理解偏差没人拦」，
修复层解决「指出问题但不知道改什么」。

## 3. 命令

设计侧出包时生成一次：

```bash
npm run emit:guardrail
```

它会遍历 `generated/packages/*/`，为每个包写入：

```
verify/verify.mjs
verify/guardrail.json
verify/baseline.json
AGENT_CONTRACT.md
```

研发侧提交前，在工程根目录跑：

```bash
node verify/verify.mjs --contract verify/guardrail.json --project . \
  --frozen verify/baseline.json --changed-since HEAD
```

`--changed-since HEAD` 只校验本次改动，存量文件不重复计入。CI 里把 `HEAD` 换成 `origin/main`。
去掉这个参数就是全量，用来盘存量问题，不要放在开发者的日常路径上。

## 4. 会拦下什么

`UNKNOWN_TOKEN`：引用了契约里没有的 `@color` / `@dimen` / `@style` / `@string` / `@drawable` / `@layout`。
输出会给出语义最近的既有 token。

`NEW_TOKEN`：在 `res/values*` 里新造了一个设计库没有的定义。这是「新增非组件库变量」的直接拦截点。
颜色与尺寸按错误处理；`style` 常被业务主题复用，降为 `NEW_STYLE` 提示，不阻断提交。

`HARDCODED_COLOR` / `HARDCODED_DIMEN`：布局文件里写了 `#02C376`、`16dp` 这类字面量。
drawable 的固有尺寸不计入，避免把矢量图标自身尺寸当成违规。

`FROZEN_CHANGED` / `FROZEN_MISSING`：公共层指纹不一致。这是「改了公共组件」的直接拦截点。

`MISSING_FILE` / `MISSING_VARIANT_RES`：交付包自身不自洽，清单登记的文件或变体资源不存在。

## 5. 现有 43 个交付包的实测

用同一套校验器全量跑了一遍，结果本身就是一份问题清单：

- 282 处 `HARDCODED_DIMEN`：组件 XML 里直接写 `0dp`、`16dp`、`40dp`、`328dp` 这类值，没有走 `@dimen`。
- 3 处 `UNKNOWN_TOKEN`：`lenovo_empty_state_illustration.xml` 与 `lenovo_tabs_text_image.xml` 引用了包内不存在的 drawable。
- 首轮还发现 70 余处 `@color/lenovo_button_*_text` 被判为未登记，核查后是 `android/color/*.xml` 的 selector 资源，
  已补进契约的 `resources.color`，属于校验器自身的口径修正。

这说明两件事：设计侧自己产出的 XML 也还没有完全 token 化；校验器第一版必须带 `--changed-since`，
否则会一次报出几百条存量，研发会直接忽略它。

## 6. 落地顺序

1. 设计侧：出包流程末尾自动执行 `npm run emit:guardrail`，让每个包自带 `verify/` 和 `AGENT_CONTRACT.md`。
2. 研发侧：把 `AGENT_CONTRACT.md` 放在工程根目录，Agent 先读它，再读 `docs/` 里的长规则。
3. 提交钩子：`pre-commit` 跑 `--changed-since HEAD`，不通过就不让提交。
4. CI：同一个命令跑 `--changed-since origin/main`，作为合并门禁。这一步才真正改变行为。
5. 走查：只做像素、交互和真机确认。token 来源、公共层改动、变体数量这些能自动判的，不再占用走查人力。

第 3、4 步是分水岭。只发命令不接门禁，Agent 依然可以「理解后忽略」。

## 7. 修复单的写法

走查发现问题时，输出尽量落到可直接执行的形态：

- 文件 + 行号 + 属性名 + 期望 token。例如 `lenovo_v2_grid_banner_content.xml:23 android:layout_width 160dp → @dimen/...`。
- 能给出 unified diff 就给 diff，研发侧 Agent 直接应用，不经过语义转述。
- 需要新增 token 的，单独走变更单，明确写「本模块缺 X 语义 token」，不要让它在不相关的模块里就近造一个。

## 8. 已知边界

- 冻结基线是相对路径快照。研发工程导入交付包后，需要按自己的 `res/` 结构重新生成一次基线，
  用 `--write-frozen <工程公共层目录> --root res`。
- 校验器只判断「引用是否闭合、是否在允许范围内」，判断不了视觉是否正确。像素验收仍然要靠走查。
- 变体数量和结构的校验目前只到 `spec.json` 的 `variants` 字段。更细的槽位一致性需要后续补 schema。
