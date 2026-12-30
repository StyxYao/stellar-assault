# 星海强袭 · STELLAR ASSAULT

「破环」　2026-12-30　Alpha 45 菜单与预告片采用

战机的机鼻从星门缺口穿过。左右三组翼面对应六秒循环，四芒星由机身留白形成。中文和英文都按向前倾斜约 11° 的角度绘制。标题不含版本号、3D 或章节名，方便续作和不同平台共用。无名质量仍是本作副标题。

## 拿到素材后

| 场景 | 推荐文件 |
|---|---|
| 游戏主界面、双语横幅 | prism/bilingual.svg |
| 纯中文或英文 | prism/zh.svg、prism/en.svg |
| 超宽英文横幅 | prism/en-wide.svg |
| 海报、视频居中片尾 | prism/poster.svg |
| 已有图标的版面 | zh-type、en-type、bilingual-type |
| 头像、角标 | symbol 或 icons/tile-1024.png |
| 浏览器小图标 | flat/micro.svg 或 icons/favicon.ico |
| 视频剪辑与透明叠图 | png 内同名透明图 |
| 六秒动态片标 | motion/Stellar-Assault-Ident.mp4，1080p、60 fps、无声，背景不透明 |
| 4K 宣传静帧 | preview/Title-CN-EN.jpg、Title-ZH.jpg、Title-EN.jpg |

prism 为银白和等离子蓝，建议用在深色底。flat 为纯色块。light 在白底使用，white 和 black 用于纯色印刷、烫印和角标。主色为深空蓝 #081C36、冰青 #79EDFF、离子蓝 #0087FA 和银白 #F5FAFF。图标中心的星形保持镂空。

四周净空至少留出图标宽度的五分之一。横向双语组合建议宽度 280 像素以上，小于 160 像素时优先选单独图标，64 像素及以下用 micro。不要在单行内挤压字形、描边、改变图标与文字间距或用系统字体重排。副标题和版本号放在净空之外。

## 工程交接

SVG 为无字体依赖的路径母版，优先以 img 引用。若同时内联多个 SVG，给渐变 ID 及引用添加唯一前缀。PNG 均从路径母版渲染。icons/tile 系列有底色，其余 PNG 透明。preview 下的菜单为本机浏览器试装，保留原发行包。游戏背景来自现有工程。

工程目录 projects/stellar-assault-3d-alpha45。将包里的 brand 文件夹放到工程根目录即可使用脚本。先运行 node brand/draw.mjs 生成 brand/export，再执行 node brand/print.mjs 导出 PNG 和宣传静帧。node brand/ident.mjs 用 Chrome 和 FFmpeg 导出六秒无声片标。node brand/trial.mjs 读取 build/Chat.html，写出 build/brand/Logo-Preview.html。node brand/screens.mjs 离线复检八个视口。上述操作不替换已发行游戏。

构建已接入 brand/trial.mjs 的 withLogo，同时生成离线版、网页和轻量版。brand/menu.css 也控制小屏布局、镜头面板和回放进度。入口替换失败应先更新选择器。机库运镜复查用 node qa/orbit45.mjs。
