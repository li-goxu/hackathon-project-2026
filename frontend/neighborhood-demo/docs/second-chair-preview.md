# 第二把椅子 · 开发预览

本轮基线为 d665130 及合并后的本地未提交改动。仅本次会话保存居民经历。

## 试玩路线

按 E 醒来，完成搬箱和调频。陈默接面之前，可以从陈伯的互动菜单选择一起听戏，或直接对准靠墙木椅按 E。对准拉出的椅子再按 E，选择坐一会儿。陈伯也坐稳后，听满六秒戏曲台。按 E 或移动键起身，再次进屋时观察陈伯留座或放下茶杯。独自离开不会影响晚饭。

饭后可以回走廊观察 202 和 204，也可以直接去敲门。王姨可能还碗、分葱或请陈伯调低声音。她听到陈伯说出谁修好广播，之后才会谈到这件事。用 Q 看附近可交互物体。Shift + N 从头开始。

## 构建和自检

在 work/bed 运行 node game.cjs，然后运行 node life-test.cjs、node resident-test.cjs、node neighbourhood-test.cjs。最后一个测试使用生成页里的 Three.js 和受控时钟，模拟的 DOM 和无 GPU 渲染器无法替代浏览器检查。

## 王姨资产

模型在本机通过 Blender 4.5.3 和 MPFB 创建，使用 MakeHuman 系统资源。女性体型、亚洲老年女性皮肤 old_asian_female、high-poly 眼睛、eyebrow001、bob01、female_elegantsuit01 和 shoes01。以上皮肤、头发、眼眉及服饰文件头均明确标注 CC0。来源见 [MakeHuman 系统素材包](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip)。wang.json 保存本次生成的顶点、贴图及姿势，供离线构建使用。条纹上衣和裙装为预览选择。

## 待继续检查

双人交接为简化动作，手指和物件尚未精确贴合。电话事件主要通过对白表达。未完成全部摄像机过渡、逐帧手部验收、更多个人习惯、三组十分钟及半小时实机观察、硬件加速性能对比和比赛视频。不要把诊断场景截图当成全流程录屏。
