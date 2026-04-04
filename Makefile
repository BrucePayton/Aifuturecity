# Aifuturecity 前端 Makefile
# 一键启动脚本

.PHONY: help install dev build clean

# 默认目标显示帮助
help:
	@echo "Aifuturecity 前端 Makefile"
	@echo ""
	@echo "可用命令:"
	@echo "  make install  - 安装依赖"
	@echo "  make dev     - 启动开发服务器 (localhost:5173)"
	@echo "  make build   - 构建生产版本"
	@echo "  make clean   - 清理缓存"

# 安装依赖
install:
	pnpm install

# 启动开发服务器
dev:
	pnpm dev

# 构建生产版本
build:
	pnpm build

# 清理缓存
clean:
	rm -rf node_modules dist
	@echo "清理完成"