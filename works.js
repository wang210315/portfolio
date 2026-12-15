// 影片按默认放映顺序排序。文件名对应 media 目录下的 MP4 和 WebP 封面。
const films = [
  ["tianshu-full","天枢Ⅱ · 从建模到入轨","空间站",100,"从第一道圆弧到地球上空，完整观看装配与入轨。","完整版"],
  ["gansu","这里是甘肃","文旅",80,"从戈壁玛瑙到月牙泉，80 秒穿过甘肃。"],
  ["xuanquan-2","悬泉一简 · 剧情版","剧情",274,"一枚汉简把今天的考古现场与月夜里的大漠连在一起。"],
  ["beijing","北京·一转眼，三千年","文旅",24,"城门、拱桥、车轮。一道弧线穿过北京的三千年。"],
  ["river","黄河九曲","纪实与栏目",418,"山西河曲跟拍纪实。导演、摄影、剪辑与包装｜王玺皓"],
  ["gannan","妈把山寄来了","剧情",160,"一张折起来的纸，展开成了甘南的群山。"],
  ["tianshu-build","天枢Ⅱ · 建模装配","空间站",60,"从中轴伸出六组辐臂，再逐段合拢环形舱。","建模装配"],
  ["tianshu-film","天枢Ⅱ · 电影演示","空间站",40,"掠过舷窗，穿过旋转环，在地球的晨光里回望天枢。","电影演示"],
  ["station-build","初代空间站建模过程","空间站",84,"从中央舱搭建到双环合拢，回看第一版空间站的制作过程。"],
  ["books","洮河书声","纪实与栏目",431,"第一期《发掘新闻》　新闻为什么要讲“客观”？"],
  ["arc","北京的弧度 · 原创配乐版","文旅",20,"将北京的建筑与纹样，剪进同一条弧线。"],
  ["arc-shanhe","北京的弧度 · 山河版","文旅",20,"同一组北京意象，换一种声音。"],
  ["beijing-beat","这里是北京 · 律动版","文旅",20],
  ["gansu-beat","这里是甘肃 · 律动版","文旅",20,"原创配乐版"],
  ["hongkong","香港","文旅",22,"维港夜色。"],
  ["xuanquan-1","悬泉一简 · 讲解版","纪实与栏目",245,"从博物馆出发，走进悬泉置的故事。"],
  ["books-opening","阅读之声 · AI 片头","练习",4],
  ["scroll","美丽甘肃 · 画轴展开","练习",9,"AI 画轴动画"],
  ["parallax","多图位移","练习",46,"以香港街景照片练习画面位移。"],
  ["titles","遇见北京 · 静态片头","练习",5],
  ["course","非线性编辑 · 课程片头","练习",15],
  ["guide-1","节目导视 01 · 节目播出单","练习",24,"无声作品"],
  ["guide-2","节目导视 02 · 四九城","练习",12,"一条中轴线的七百年　·　无声作品"],
  ["guide-3","节目导视 03 · 稍后","练习",5],
  ["guide-4","节目导视 04 · 告白夏日","练习",26]
].map(([id,title,category,seconds,note,edition])=>({id,title,category,seconds,note,edition,src:'media/'+id+'.mp4',poster:'media/'+id+'.webp'}));
const highlights = {
 id:"showreel",title:"王玺皓 · 学期作品混剪",category:"2026 秋 · 非线性剪辑",seconds:60,src:"art/reel.mp4?v=3a2642c954",poster:"art/reel-fall.webp",
 note:"本学期 22 部作品选段　·　配乐《月照河西》"
};
const photos = [
 ["fresh-06","山野星轨","天际"],
 ["fresh-01","北京，华灯初上","城市"],
 ["fresh-12","银河","天际",1760/1184],
 ["fresh-02","柳荫石桥","城市"],
 ["fresh-03","脚下的光","城市"],
 ["fresh-04","高架桥下","城市"],
 ["fresh-05","三花猫","城市",2/3],
 ["fresh-08","灰墙白花","城市",1279/1706],
 ["fresh-10","高山湖畔","途中",3/4],
 ["fresh-11","木屋小憩","途中",3/4],
 ["window","窗前剪影","途中",4/3],
 ["fresh-09","航迹","天际",4/3],
 ["fresh-07","港湾天际线","香港",4/3],
 ["tram","街角的电车","香港"],
 ["taxi","红色的士","香港"],
 ["neon","暮色街头","香港"],
 ["incense","一缕香烟","河曲"],
 ["river","黄河岸边","河曲"],
 ["eaves","青砖与飞檐","河曲"],
 ["sunset","落日前的树影","河曲"],
 ["corridor","走廊尽头","途中"]
].map(([id,title,category,ratio=3/2])=>({id,title,category,ratio,src:'stills/'+id+'.webp'}));

// Play the selected video on demand from GitHub Pages.
const videoRoot = '';
const compactVideo = matchMedia('(max-width:760px), (pointer:coarse)').matches || (navigator.connection && navigator.connection.saveData);
for(const film of [...films,highlights]){
  if(film.edition)film.alternate='https://wangxihao-film.pages.dev/'+film.src;
  const mobile = film===highlights?'art/reel-mobile.mp4':film.id==='station-build'?'media/station-mobile.mp4':'';
  if(mobile)film.lite=videoRoot+mobile;
  film.src=compactVideo && film.lite ? film.lite : videoRoot+film.src;
}
