import re
from html import unescape

GUIDES = {
    7009: ("豆雁在北方繁殖，秋天结群南下。在长江中下游越冬时，雁群常在浅水夜宿，白天飞往草滩觅食。",
           ["头颈深褐，背部有浅色羽缘。", "黑嘴靠近嘴尖处有橙黄色带，宽度因个体而异。", "腿脚橙黄，飞行时可见白色尾上覆羽。"],
           "晚秋至早春，留意湖滨草洲、浅滩和收割后的农田。", "用望远镜在岸上观察。雁群集体抬头警戒时，请缓慢后退。"),
    128032: ("构树是雌雄异株的落叶乔木。同一棵树上能长出形状各异的叶子，橙红色的小球则由许多小花结成的果实聚在一起形成。",
             ["叶缘有锯齿，叶片可完整或深裂。", "叶面粗糙，叶背密生灰白色柔毛。", "雄花序长条下垂，雌花序呈球形，成熟后形成橙红色聚花果。"],
             "常见于路边、河岸和林缘。武汉春季开花，入夏后可观察果实逐渐转色。", "拍下不同叶形作比较，勿折枝、采摘或尝食路边果实。"),
    204491: ("鹊鸲是武汉四季可见的鸣禽。它常在地面跳跃捕虫，停下时把长尾向上翘起，清晨又会登上高枝鸣唱。",
             ["雄鸟头胸亮黑，雌鸟相应部位偏灰。", "折起的翅膀有醒目的白色长斑。", "腹部白，翘尾或展尾时可见白色外侧尾羽。"],
             "公园灌丛、庭院和林缘全年可见，春夏清晨尤其容易听到歌声。", "不播放鸟鸣诱拍，不投喂高盐食物，发现巢洞请绕行。"),
    2599: ("普通翠鸟常在水边低枝上等待猎物。发现小鱼后，它会俯冲入水，再回到栖枝上调整鱼的方向，通常从鱼头开始吞咽。",
           ["嘴长而直，头大、尾短。", "背中央有一道明亮的蓝色纵纹。", "腹部橙棕，喉部和颈侧有白斑。"],
           "武汉全年可见，留意池塘、缓流溪沟和湖岸伸向水面的细枝。", "远离岸壁巢洞，保留它反复使用的栖枝，不用活饵诱拍。"),
}


def guide(e):
    if e["taxon_id"] in GUIDES:
        summary, tips, habitat, reminder = GUIDES[e["taxon_id"]]
    else:
        plant = e["iconic_taxon"] == "Plantae"
        bird = e["iconic_taxon"] == "Aves"
        tips = (["观察叶片互生还是对生。", "拍清叶缘、叶脉与叶背。", "记录花序形状和果实颜色。"] if plant else
                ["对照嘴形和头部斑纹。", "观察翅斑和尾羽外缘。", "记录鸣声和飞行姿态。"] if bird else
                ["记录体形与参照物的大小。", "拍摄侧面和背面纹路。", "记录附着的植物或周围环境。"])
        wiki = unescape(re.sub("<[^>]+>", "", e.get("wikipedia_summary") or "")).strip()
        summary = wiki if re.search("[一-鿿]", wiki) else f"{e['name_zh']}（{e['name_sci']}），属于{e['category']}类群。{e['rarity_reason']}。"
        habitat = "可在" + "、".join(e["zones"]) + "留意它。" if e.get("zones") else "可结合地图上的观测点判断常见生境。"
        habitat += "月份曲线反映目击记录，也会受观察人数影响。"
        reminder = "请勿折枝或采摘，沿步道观察。" if plant else "保持距离，不追逐、触碰或投喂。"
    return dict(summary=summary, identification_tips=tips, habitat_season=habitat, gentle_reminder=reminder)


def timeline(iconic, data):
    mode = {"Plantae": "plant", "Aves": "bird"}.get(iconic, "animal")
    months = {str(i): 0 for i in range(1, 13)}
    city = data.get("monthly_city", months)
    result = dict(mode_hint=mode, monthly_city=city, monthly_global=data.get("monthly_global", months),
                  yearly_city=data.get("yearly_city", {str(i): 0 for i in range(2016, 2027)}))
    labels = {}
    if mode == "plant":
        flower, fruit = (data.get(k, months) for k in ("flowering", "fruiting"))
        result["phenology"] = dict(flowering=flower, fruiting=fruit)
        for m in months:
            bloom = flower[m] / (max(flower.values()) or 1)
            ripe = fruit[m] / (max(fruit.values()) or 1)
            if max(bloom, ripe) >= .6:
                labels[m] = "🌸 盛花期" if bloom >= ripe else "🍒 盛果期"
            elif m in ("11", "12", "1"):
                labels[m] = "🍂 休眠越冬期"
            elif int(m) < int(max(flower, key=flower.get)):
                labels[m] = "🌱 抽芽含苞期"
            else:
                labels[m] = "🌿 枝叶生长期" if int(m) < 9 else "🍂 秋季转色期"
    else:
        winter = sum(city[str(i)] for i in (11, 12, 1, 2))
        summer = sum(city[str(i)] for i in (5, 6, 7, 8))
        kind = "冬候鸟" if winter > 4 * summer else "夏候鸟" if summer > 4 * winter else "四季留居"
        if not sum(city.values()):
            kind = "记录不足"
        result["migration"] = kind if mode == "bird" else "冬季活跃" if kind == "冬候鸟" else "夏季活跃" if kind == "夏候鸟" else kind
        for m in months:
            i = int(m)
            season = i % 12 // 3
            if mode == "animal":
                label = ("❄️ 冬季活动", "🌱 春季活动", "☀️ 夏季活动", "🍂 秋季活动")[season]
            elif kind in ("冬候鸟", "夏候鸟"):
                phase = 0 if i <= 2 or i >= 11 else 1 if i <= 4 else 2 if i <= 8 else 3
                label = (("❄️ 飞抵本地越冬", "🪽 春季北迁启程", "☀️ 北方高纬繁殖季", "🍂 秋季南迁归来")
                         if kind == "冬候鸟" else
                         ("❄️ 南方越冬", "🪽 春季北迁归来", "☀️ 本地繁殖育雏", "🍂 秋季南迁启程"))[phase]
            elif kind == "记录不足":
                label = "本市观测记录不足"
            else:
                label = ("❄️ 冬季留居陪伴", "🌸 春季鸣唱求偶", "☀️ 夏季育雏活跃", "🍂 秋季林间觅食")[season]
            labels[m] = label
    return dict(result, month_labels=labels)
