# 项目协作说明

- 使用原生 HTML、CSS 和 JavaScript，保持网站可由静态 HTTP 服务直接提供。站内资源使用相对路径，以兼容 GitHub Pages 项目子目录。
- 页面结构与静态回退保存在 `index.html`，样式在 `assets/css/style.css`，数据渲染在 `assets/js/main.js`。使用 `data/profile.json` 和 `data/publications.json` 维护资料和论文。
- 只有站点所有者提供或确认的资料可以公开。保留可辨认的占位内容，隐藏没有实际网址的链接。论文图需要准确的替代文字。
- 首页保持 About 和 Publications 两个内容区。修改后通过本地 HTTP 检查桌面和移动布局、键盘导航、照片和缩略图回退，以及缺少可选链接的条目。基础个人信息及导航在 JavaScript 禁用时应能使用。
- GitHub Pages 从 `main` 分支根目录发布，保留 `.nojekyll`。获得站点所有者明确批准后才可推送到 GitHub 或部署。仓库中仅存放站点文件与公开资料。
