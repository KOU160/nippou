#!/usr/bin/env bash
# One-time GCP setup for GitHub Actions -> Cloud Run deployment.
# Requires: gcloud CLI, authenticated as a user/owner with IAM admin rights
# on the target project (`gcloud auth login`).
set -euo pipefail

PROJECT_ID="nippou-502012"
REGION="asia-northeast1"
AR_REPO="sales-daily-report"
SA_NAME="github-actions-deployer"
SA_EMAIL="${SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"
POOL_ID="github-pool"
PROVIDER_ID="github-provider"
GITHUB_REPO="KOU160/nippou"

echo "== Setting active project =="
gcloud config set project "${PROJECT_ID}"

echo "== Enabling required APIs =="
gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  iamcredentials.googleapis.com \
  cloudresourcemanager.googleapis.com \
  --project="${PROJECT_ID}"

echo "== Creating Artifact Registry repository (skips if it already exists) =="
gcloud artifacts repositories describe "${AR_REPO}" \
  --location="${REGION}" --project="${PROJECT_ID}" >/dev/null 2>&1 || \
gcloud artifacts repositories create "${AR_REPO}" \
  --repository-format=docker \
  --location="${REGION}" \
  --project="${PROJECT_ID}"

echo "== Creating deployer service account (skips if it already exists) =="
gcloud iam service-accounts describe "${SA_EMAIL}" --project="${PROJECT_ID}" >/dev/null 2>&1 || \
gcloud iam service-accounts create "${SA_NAME}" \
  --project="${PROJECT_ID}" \
  --display-name="GitHub Actions deployer"

echo "== Granting roles to the deployer service account =="
for ROLE in roles/run.admin roles/artifactregistry.writer roles/iam.serviceAccountUser; do
  gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
    --member="serviceAccount:${SA_EMAIL}" \
    --role="${ROLE}" \
    --condition=None \
    --quiet
done

echo "== Creating Workload Identity Pool (skips if it already exists) =="
gcloud iam workload-identity-pools describe "${POOL_ID}" \
  --location="global" --project="${PROJECT_ID}" >/dev/null 2>&1 || \
gcloud iam workload-identity-pools create "${POOL_ID}" \
  --project="${PROJECT_ID}" \
  --location="global" \
  --display-name="GitHub Actions Pool"

echo "== Creating Workload Identity Provider, restricted to ${GITHUB_REPO} (skips if it already exists) =="
gcloud iam workload-identity-pools providers describe "${PROVIDER_ID}" \
  --location="global" --workload-identity-pool="${POOL_ID}" --project="${PROJECT_ID}" >/dev/null 2>&1 || \
gcloud iam workload-identity-pools providers create-oidc "${PROVIDER_ID}" \
  --project="${PROJECT_ID}" \
  --location="global" \
  --workload-identity-pool="${POOL_ID}" \
  --display-name="GitHub Actions Provider" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
  --attribute-condition="assertion.repository=='${GITHUB_REPO}'" \
  --issuer-uri="https://token.actions.githubusercontent.com"

echo "== Allowing ${GITHUB_REPO} to impersonate the deployer service account =="
PROJECT_NUMBER=$(gcloud projects describe "${PROJECT_ID}" --format='value(projectNumber)')
gcloud iam service-accounts add-iam-policy-binding "${SA_EMAIL}" \
  --project="${PROJECT_ID}" \
  --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL_ID}/attribute.repository/${GITHUB_REPO}" \
  --quiet

WIF_PROVIDER="projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL_ID}/providers/${PROVIDER_ID}"

echo
echo "== Done. Add these as GitHub Actions secrets (repo Settings > Secrets and variables > Actions) =="
echo "GCP_WORKLOAD_IDENTITY_PROVIDER = ${WIF_PROVIDER}"
echo "GCP_SERVICE_ACCOUNT            = ${SA_EMAIL}"
