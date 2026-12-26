# 留一截春天 · 一碗热面

一款第一人称邻里生活游戏。独自在家时，门外有人敲门。帮陈伯把纸箱搬进屋，修好旧收音机，再端着他做的晚饭回家。路上也可以停下来弹木琴、投纸团，或帮他照看窗台的花。

## 直接运行

下载完整文件 [outputs/home.html](outputs/home.html)，用开启 WebGL 2 的桌面 Edge 或 Chrome 打开。模型、纹理和脚本内嵌，解码需要几秒钟。无需登录、联网或启动服务器。GitHub 的文件预览页不能运行游戏。

## 操作

- WASD 移动，鼠标拖动环顾，滚轮调节视野。靠近并用中央白点瞄准，出现提示后单按 E。
- 金色代表主线，R 转向目标。薄荷绿色代表可选互动。按 Q 查看附近物件，点击名称转向物件，再走近互动。
- B 拿球，按住空格瞄准蓄力，松开投掷。E 放下，X 归位。在走廊空手按 X 重摆球瓶。
- Tab 查看操作并暂停，M 切换声音，H 隐藏界面。双手端着晚饭或搬箱子时，请先完成搬运。

## 自由玩法

| 地点 | 可以尝试的事 |
| --- | --- |
| 203 室 | 在木琴旁按 Z 听示范，用数字键 1–8 回奏。调风扇、开台灯、转百叶窗，或把纸团投进篓里。 |
| 走廊 | 看公告，按邻居的门铃，尝试用两球击倒六个瓶子。 |
| 陈伯家 | 开水龙头、接水、浇花。给煮蛋计时，指针进入金色区间时关火。拿到水果后按 F 吃掉，也可以走近陈伯，瞄准他按 E 分享。 |

## 源码和测试

在仓库根目录执行下列命令。建议使用 Node.js 22 或更高版本。只重新打包现有卧室和游戏脚本无需安装依赖。

    cd work/bed
    node game.cjs

修改 main.ts 后先安装依赖并重建卧室。浏览器测试需要本机有 Microsoft Edge。

    npm install
    npm run build
    node game.cjs
    node objects.cjs
    node fullplay.cjs

game.cjs 将卧室基底 203.html、scenes.js、game.js、sandbox.js 和 walking.json 合成 outputs/home.html。objects.cjs 检查互动列表及投掷，fullplay.cjs 使用普通按键执行主线。测试截图放在 outputs 下。

## 素材

Three.js 的 MIT 许可见 [THREE-LICENSE.txt](work/bed/THREE-LICENSE.txt)。角色使用 Blender、MPFB 与 MakeHuman CC0 系统素材包制作。材质与环境图来自 Poly Haven 的 CC0 资源 [木材](https://polyhaven.com/a/medieval_wood)、[墙面](https://polyhaven.com/a/plastered_wall_02)、[地板](https://polyhaven.com/a/old_wood_floor) 和 [街景](https://polyhaven.com/a/urban_street_01)。
