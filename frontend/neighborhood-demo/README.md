# 留一截春天 · 一碗热面

一款第一人称邻里生活游戏。独自在家时，门外有人敲门。帮陈伯把纸箱搬进屋，修好旧收音机，再端着他做的晚饭回家。路上也可以停下来弹木琴、投纸团，或帮他照看窗台的花。

## 直接运行

下载完整文件 [outputs/home.html](outputs/home.html)，用开启 WebGL 2 的桌面 Edge 或 Chrome 打开。模型、纹理和脚本内嵌，解码需要几秒钟。无需登录、联网或启动服务器。GitHub 的文件预览页不能运行游戏。

## 故事与演示

从主菜单选择「新的故事」。按 E 醒来。第一晚把面端回 203，揭开碗盖后可以自由活动。自由探索时，现实 20 分钟对应游戏一天。墙钟、昼夜光照和邻居作息共用剧情时间。在 203 按 T 可以休息到早晨、午后或傍晚。

- 第二天早晨出门听邻居聊天。F3 可以观察谁知道了哪件事。与王姨交谈，选择「送礼物」并送出凤仙花种，跟着她看看走廊的空盆。
- 午后去 204，陈伯睡着后可以帮他盖毯子。第三天早晨王姨会给送过花种的陈默回礼，没接到可以去 203 门边找。
- 一起听过戏、吃过饭或盖过毯子后，第三天起傍晚 17–21 点有机会收到陈伯的晚饭邀请。如果惹他生气，请先道歉。到 204 选择留下吃面，再对准椅子坐下。饭后仍能继续玩。

主菜单「演示选段」或游戏中 F2 打开八个预设，数字 1–8 或鼠标选择。建议依次展示 4（邻居谈话）、5（送花种）、7（回礼）、8（晚饭）。各选段独立，切换会重新加载页面。演示中 F4 暂停或恢复，F6 重播，Tab 返回主菜单。

正常游玩在非动作时段自动保存到当前浏览器，演示不会覆盖。继续游戏请使用同一浏览器和文件路径。保存剧情、人物关系、礼物与时间，临时动作和散落物位置可能重置。浏览器禁用本地存储时无法续玩。

## 操作

- WASD 移动，鼠标拖动环顾，滚轮调节视野。靠近并用中央白点瞄准，出现提示后单按 E。
- 金色代表主线，R 转向目标。薄荷绿色代表可选互动。按 Q 查看附近物件，点击名称转向物件，再走近互动。
- 搬纸箱时按 X 或点击放下按钮，瞄准地上的箱子按 E 重新抱起。交付时对准陈伯家的餐桌按 E。
- 首次按键或点击画面后开启音效。对白优先使用系统中文语音，语音不可用时以提示音和字幕代替。
- B 拿球，按住空格瞄准蓄力，松开投掷。E 放下，X 归位。在走廊空手按 X 重摆球瓶。
- Tab 暂停，查看操作并切换流畅、均衡、清晰三个画质档位（默认均衡），M 切换声音，H 隐藏界面。203、204 的门都可以随时从两侧按 E 通行，提前进入或临时折返不会跳过任务。抱箱子或端晚饭时可正常进出，手持玩具或水果时开门会自动将其归位。自由探索时可以从 Tab 菜单返回主菜单。

## 自由玩法

| 地点 | 可以尝试的事 |
| --- | --- |
| 203 室 | 瞄准双门衣柜按 E 展开或合上。柜内有挂衣、叠衣和收纳盒。在木琴旁按 Z 听示范，用数字键 1–8 回奏。调风扇、开台灯、转百叶窗，或把纸团投进篓里。 |
| 走廊 | 看公告，按邻居的门铃，尝试用两球击倒六个瓶子。 |
| 陈伯家 | 开水龙头、接水、浇花。给煮蛋计时，指针进入金色区间时关火。拿到水果后按 F 吃掉，也可以走近陈伯，瞄准他按 E 分享。 |

## 源码和测试

在 work/bed 中运行 node game.cjs 后，使用 node neighbourhood-test.cjs 检查旧交互，使用 node --expose-gc neighbourhood-test.cjs --spring 检查跨天和八个独立演示选段。

今后在 `E:\黑客松\frontend\neighborhood-demo` 维护这个项目。请在该目录执行下列命令。建议使用 Node.js 22 或更高版本。只重新打包现有卧室和游戏脚本无需安装依赖。

    cd work/bed
    node game.cjs

修改 main.ts 后先安装依赖并重建卧室。浏览器测试需要本机有 Microsoft Edge。

    npm install
    npm run build
    node game.cjs
    node objects.cjs
    node fullplay.cjs
    node doors-test.cjs

game.cjs 将卧室基底 203.html、scenes.js、game.js、furnishings.js、sandbox.js、audio.js、parcel.js、resident.js、performance.js 和 walking.json 合成 outputs/home.html。objects.cjs 检查互动列表及投掷，fullplay.cjs 使用普通按键执行主线。测试截图放在 outputs 下。

## 性能和动作测试

在 work/bed 运行以下命令。动作测试覆盖 20、30、60、120 Hz 更新频率，检查路线、最大移动速度和回到玩家身旁的距离。基准测试用 Edge 强制连续重绘，预热 15 帧后统计 70 帧，报告中位数、平均帧耗时和第 95 百分位。窗口大小与 3D 绘图缓冲区大小可能不同。

    node resident-test.cjs
    node bench.cjs balanced 1920 1080

resident.js 管理陈伯的绕行、转身、加减速和步态混合。performance.js 管理画质和阴影缓存。默认均衡档的 3D 画面上限为 115.2 万像素，界面独立渲染。陈伯使用跟随脚下的接触阴影。新增会移动的道具时，在动作完成后设置 renderer.shadowMap.needsUpdate，或关闭道具投影，避免缓存中残留旧阴影。

## 素材

Three.js 的 MIT 许可见 [THREE-LICENSE.txt](work/bed/THREE-LICENSE.txt)。角色使用 Blender、MPFB 与 MakeHuman CC0 系统素材包制作。材质与环境图来自 Poly Haven 的 CC0 资源 [木材](https://polyhaven.com/a/medieval_wood)、[墙面](https://polyhaven.com/a/plastered_wall_02)、[地板](https://polyhaven.com/a/old_wood_floor) 和 [街景](https://polyhaven.com/a/urban_street_01)。


