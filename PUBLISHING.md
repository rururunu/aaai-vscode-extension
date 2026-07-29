# 打包与发布

本文档用于发布 AAAi IDE Context 的 VS Code 扩展。

## 1. 发布前检查

1. 同时更新 `package.json` 与 `package-lock.json` 中的版本号。
2. 更新 README 和 Marketplace 发布说明。
3. 确认没有提交 Personal Access Token、`.idea/` 或生成的 VSIX。

```powershell
git status --short
npm ci
npm run check
npm run compile
```

## 2. 生成 VSIX

```powershell
npm run package
```

产物位于仓库根目录：

```text
aaai-ide-context-<version>.vsix
```

生成校验值：

```powershell
Get-FileHash .\aaai-ide-context-<version>.vsix -Algorithm SHA256
```

## 3. 本地安装验证

```powershell
code --install-extension .\aaai-ide-context-<version>.vsix --force
```

重启 VS Code 后验证：

1. 选择一段非空文本，确认 AAAi 收到文件、工作区、语言和选区。
2. 清空选区，确认不再发送请求。
3. 只移动光标或输入文本，确认不会产生空选区 payload。
4. AAAi 未运行时，确认编辑器功能不受影响。

## 4. 上传 VS Code Marketplace

### 命令行发布

在 Azure DevOps 中为 Marketplace publisher 创建 Personal Access Token。令牌只放在当前终端环境变量中：

```powershell
$env:VSCE_PAT = "<token>"
npx @vscode/vsce publish --packagePath .\aaai-ide-context-<version>.vsix -p $env:VSCE_PAT
Remove-Item Env:VSCE_PAT
```

`package.json` 中的 publisher 是 `aaai`。执行发布的账号必须有该 publisher 的权限。

### 网页上传

1. 打开 [Visual Studio Marketplace 管理页](https://marketplace.visualstudio.com/manage)。
2. 选择 publisher `aaai`。
3. 选择扩展并上传生成的 VSIX。
4. 核对版本、README 和发布说明后提交。

同一版本号不能重复上传。若上传失败后需要重新发布，先递增 patch 版本并重新打包。

## 5. 可选：上传 Open VSX

```powershell
$env:OVSX_PAT = "<token>"
npx ovsx publish .\aaai-ide-context-<version>.vsix -p $env:OVSX_PAT
Remove-Item Env:OVSX_PAT
```

## 6. 发布后

```powershell
git tag vscode-v<version>
git push origin vscode-v<version>
```

从 Marketplace 重新安装正式版本并完成一次非空/空选区回归验证。

