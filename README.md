# 大雄的家 · 作品集

在线访问：**https://zyzbigdiaozero.github.io/nobi-home-portfolio/**

《大雄的家》作品集展示页：一支 1 分 30 秒的 1080P 作品影片，配合项目介绍、个人分工说明，以及「进入大雄的家」3D 漫游入口。

- 影片：[assets/video/nobi-home-1080p.mp4](assets/video/nobi-home-1080p.mp4)（1920×1080，约 75 MB，H.264 High + AAC 192k，已做 faststart）
- 分享版：[assets/video/nobi-home-720p.mp4](assets/video/nobi-home-720p.mp4)（1280×720，约 24 MB，小屏设备默认使用，可在播放器右下角切换）
- 漫游入口：[野比家 · 四季漫游](https://zyzbigdiaozero.github.io/nobi-home-four-seasons/)（源码见 [nobi-home-four-seasons](https://github.com/zyzbigdiaozero/nobi-home-four-seasons)）

## 页面功能

- 自定义视频播放器：封面、进度条（含 8 个章节刻度与缓冲显示）、音量、倍速、1080P / 720P 切换、全屏、键盘操作（空格 / K 播放暂停、← → 快退快进 5 秒、M 静音、F 全屏）。
- 章节列表与视频联动，点击跳转并对应当前章节高亮。
- 作品介绍与分工说明、引语、3D 漫游入口与截图、操作按键提示。
- 适配桌面与手机：小屏自动切换 720P、触屏进度拖动、iOS 原生全屏回退，支持 `prefers-reduced-motion`。

## 目录

```
index.html
assets/
  css/style.css
  js/main.js
  img/            cover.jpg、roam-*.jpg、favicon.svg
  fonts/          display.woff2（思源宋体按页面用字裁剪的子集，OFL 许可见 OFL.txt）
  video/          nobi-home-1080p.mp4、nobi-home-720p.mp4
```

字体为 Noto Serif SC（SIL Open Font License 1.1），仅嵌入页面实际使用的约 540 个字符；Three.js 漫游页面的许可信息见其自身仓库。

## 更新内容

- 重新压缩影片（例如调整码率）后，保持文件名不变覆盖 `assets/video/` 下对应文件即可；若修改了时长或章节时间，请同步更新 `assets/js/main.js` 顶部的 `CHAPTERS`。
- 纯静态站点，任何静态服务器均可托管；GitHub Pages 直接发布 `main` 分支根目录。
