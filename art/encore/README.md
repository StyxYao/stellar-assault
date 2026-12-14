# Alpha 14 Encore

第一至第三关在战斗计时 02:58、02:59、03:23 进入后半程，首领优先。本机原件为 stage1.wav、stage2.wav、stage3.wav。build.mjs 按原始文件摘要匹配裁切点和音量，输出 160 kbps MP3，原件保持不变。源码包只含对应的 stage1.mp3、stage2.mp3、stage3.mp3，重建时直接复制。更换歌曲请用同名 WAV 或已处理好的 MP3，WAV 优先。新 WAV 不会套用旧歌裁切。发布前执行 npm run build、node qa/encore.mjs、node qa/encore.mjs web 和 python3 package.py。
