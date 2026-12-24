# Android APK 自动打包工作流

工作流文件：`.github/workflows/android-apk.yml`

## 当前状态

该工作流已加入仓库，但**当前仓库还没有完整的 Cocos Creator 编辑器工程、已保存的主场景和 Prefab**，因此现在不能直接产出可安装 APK。已有的 `cocos/assets/scripts/` 是组件源码，不等于完整 Cocos 工程。

## 工作流行为

- 手动触发：GitHub 仓库 Actions 页面选择 **Android APK**，点击 **Run workflow**。
- 发布触发：推送形如 `v0.1.0` 的 Git tag。
- 首先在 GitHub 托管的 Ubuntu Runner 上运行单元测试、TypeScript 类型检查和规则层构建。
- 然后在自托管 Windows Runner 上调用 Cocos Creator 3.8 CLI 构建 Android。
- APK 上传为 Actions Artifact；tag 触发时还会附加到 GitHub Release。

## 必需的构建机器

需要一台 Windows x64 自托管 GitHub Actions Runner，并预先安装和配置：

- 与项目匹配的 Cocos Creator 3.8.x。
- Android SDK、Android NDK、JDK，以及 Cocos Creator Android 构建所需组件。
- 可用的 Android 构建环境变量和许可/组件配置。

在仓库 Settings -> Actions -> Runners 添加 Runner，并为它配置以下自定义标签：

- `cocos-creator-3-8`
- `android`

默认标签还需包含 `self-hosted`、`Windows`、`X64`。

## 仓库 Variables

在 Settings -> Secrets and variables -> Actions -> Variables 中添加：

| 名称 | 值 |
| --- | --- |
| `COCOS_CREATOR_CLI` | Runner 上 `CocosCreator.exe` 的完整路径 |
| `COCOS_PROJECT_DIR` | Runner 工作区中 Cocos Creator 工程的绝对路径 |

注意：`COCOS_PROJECT_DIR` 必须指向真正的 Creator 工程根目录，其中应有 `assets/` 和 `settings/`。不能指向当前仓库根目录，除非已在该位置创建完整 Creator 工程。

## 下载 APK

工作流成功后，在对应 Actions run 页面底部的 Artifacts 下载 `CardGame-Android-APK`。若通过 tag 触发，也可从 GitHub Releases 下载 APK。

当前生成的是 Debug APK，用于开发测试；正式发布前还需要配置应用签名并构建 Release APK。不要把签名密码或密钥提交到仓库。
