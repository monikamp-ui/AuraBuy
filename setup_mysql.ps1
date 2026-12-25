# AuraBuy MySQL Setup Script
# Run this script in PowerShell to configure backend/.env, create aurabuy_db,
# apply Django migrations, and seed sample data into MySQL 8.0.

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "=== AuraBuy MySQL Database Setup ===" -ForegroundColor Cyan

$dbName = Read-Host "MySQL database name [aurabuy_db]"
if ([string]::IsNullOrWhiteSpace($dbName)) { $dbName = "aurabuy_db" }

$dbUser = Read-Host "MySQL username [root]"
if ([string]::IsNullOrWhiteSpace($dbUser)) { $dbUser = "root" }

$securePwd = Read-Host "MySQL password for $dbUser" -AsSecureString
$bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePwd)
$dbPassword = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
[System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)

$dbHost = Read-Host "MySQL host [127.0.0.1]"
if ([string]::IsNullOrWhiteSpace($dbHost)) { $dbHost = "127.0.0.1" }

$dbPort = Read-Host "MySQL port [3306]"
if ([string]::IsNullOrWhiteSpace($dbPort)) { $dbPort = "3306" }

# Generate a random Django SECRET_KEY
$secretKey = & "$PSScriptRoot\backend\.venv\Scripts\python.exe" -c "import secrets; print(secrets.token_urlsafe(50))"

$envContent = @"
SECRET_KEY=$secretKey
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

DB_NAME=$dbName
DB_USER=$dbUser
DB_PASSWORD=$dbPassword
DB_HOST=$dbHost
DB_PORT=$dbPort

CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
"@

$envPath = Join-Path $PSScriptRoot "backend\.env"
Set-Content -Path $envPath -Value $envContent -Encoding UTF8
Write-Host "Saved backend/.env" -ForegroundColor Green

# Validate database name to prevent invalid identifiers
if ($dbName -notmatch '^[A-Za-z0-9_]+$') {
    throw "Database name may only contain letters, numbers, and underscores."
}

# Create database if it does not exist using PyMySQL
$pyScript = @'
import os, sys, pymysql
from dotenv import load_dotenv
load_dotenv(sys.argv[1])
db = os.getenv("DB_NAME")
conn = pymysql.connect(
    host=os.getenv("DB_HOST"),
    port=int(os.getenv("DB_PORT")),
    user=os.getenv("DB_USER"),
    password=os.getenv("DB_PASSWORD"),
)
with conn.cursor() as cur:
    cur.execute(f"CREATE DATABASE IF NOT EXISTS `{db}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
conn.commit()
conn.close()
print(f"Database {db} ready.")
'@
& "$PSScriptRoot\backend\.venv\Scripts\python.exe" -c $pyScript $envPath

Write-Host "Applying Django migrations..." -ForegroundColor Cyan
& "$PSScriptRoot\backend\.venv\Scripts\python.exe" "$PSScriptRoot\backend\manage.py" migrate

Write-Host "Seeding AuraBuy catalog, restaurants, offers, and demo users..." -ForegroundColor Cyan
& "$PSScriptRoot\backend\.venv\Scripts\python.exe" "$PSScriptRoot\backend\manage.py" seed_aurabuy

Write-Host ""
Write-Host "AuraBuy setup complete!" -ForegroundColor Green
Write-Host "Run backend:  .\backend\.venv\Scripts\python.exe .\backend\manage.py runserver"
Write-Host "Run frontend: npm run dev --prefix .\frontend"
Write-Host ""
