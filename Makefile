PROJECT_ID := nippou-502012
REGION := asia-northeast1
SERVICE := sales-daily-report
AR_REPO := sales-daily-report
IMAGE := $(REGION)-docker.pkg.dev/$(PROJECT_ID)/$(AR_REPO)/$(SERVICE)
TAG ?= $(shell git rev-parse --short HEAD)

.PHONY: help install dev lint typecheck test build \
	docker-build docker-push gcp-bootstrap deploy

help:
	@echo "install         依存関係インストール"
	@echo "dev             開発サーバー起動"
	@echo "lint            ESLint実行"
	@echo "typecheck       tsc --noEmit"
	@echo "test            Vitest実行"
	@echo "build           Next.jsの本番ビルド"
	@echo "docker-build    Dockerイメージをローカルビルド ($(IMAGE):$(TAG))"
	@echo "docker-push     Artifact Registryへpush(要 gcloud auth configure-docker)"
	@echo "gcp-bootstrap   Artifact Registry/サービスアカウント/WIFの初期構築(要gcloud認証、初回のみ)"
	@echo "deploy          ビルド・push・Cloud Runへのデプロイを一括実行(要gcloud認証)"

install:
	npm ci

dev:
	npm run dev

lint:
	npm run lint

typecheck:
	npx tsc --noEmit

test:
	npm run test

build:
	npm run build

docker-build:
	docker build -t $(IMAGE):$(TAG) -t $(IMAGE):latest .

docker-push: docker-build
	gcloud auth configure-docker $(REGION)-docker.pkg.dev --quiet
	docker push $(IMAGE):$(TAG)
	docker push $(IMAGE):latest

gcp-bootstrap:
	./scripts/gcp-bootstrap.sh

deploy: docker-push
	gcloud run deploy $(SERVICE) \
		--project=$(PROJECT_ID) \
		--region=$(REGION) \
		--image=$(IMAGE):$(TAG) \
		--platform=managed
