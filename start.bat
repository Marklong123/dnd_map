@echo off
chcp 65001 >nul
title DND 图谱地图 - 本地服务
echo ========================================
echo    DND 图谱地图 - 启动本地服务
echo ========================================
echo.
echo 正在启动本地服务...
echo 访问地址: http://127.0.0.1:8080
echo.
echo 按 Ctrl+C 停止服务
echo ========================================
echo.

REM 延迟 1 秒后自动打开浏览器
start "" cmd /c "timeout /t 1 /nobreak >nul && start http://127.0.0.1:8080"

REM 优先使用 Python 3
python -m http.server 8080 2>nul
if %errorlevel% neq 0 (
    REM 尝试使用 Python 2
    python -m SimpleHTTPServer 8080 2>nul
    if %errorlevel% neq 0 (
        echo.
        echo [错误] 未找到 Python，请安装 Python 后重试。
        echo 下载地址: https://www.python.org/downloads/
        echo.
        pause
    )
)
