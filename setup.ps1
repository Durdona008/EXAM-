# ============================================================
#  Luna Brew — Loyihani ishga tushirish skripti
#  Ishlatish: PowerShell-da  .\setup.ps1  deb yozing
# ============================================================

Write-Host ""
Write-Host "  ☕  Luna Brew — Setup" -ForegroundColor Yellow
Write-Host "  ================================" -ForegroundColor DarkGray
Write-Host ""

# 1. Backend dependencies
Write-Host "📦 Backend paketlar o'rnatilmoqda..." -ForegroundColor Cyan
npm install
if ($LASTEXITCODE -ne 0) { Write-Host "❌ npm install xato!" -ForegroundColor Red; exit 1 }

# 2. Frontend dependencies
Write-Host ""
Write-Host "📦 Frontend paketlar o'rnatilmoqda..." -ForegroundColor Cyan
Set-Location frontend
npm install
if ($LASTEXITCODE -ne 0) { Write-Host "❌ Frontend npm install xato!" -ForegroundColor Red; exit 1 }
Set-Location ..

# 3. Docker (Postgres + Redis)
Write-Host ""
Write-Host "🐳 Docker: PostgreSQL va Redis ishga tushirilmoqda..." -ForegroundColor Cyan
docker compose up -d postgres redis
if ($LASTEXITCODE -ne 0) {
    Write-Host "⚠️  Docker ishlamadi. PostgreSQL va Redis qo'lda ishga tushirilganiga ishonch hosil qiling." -ForegroundColor Yellow
}

# 4. Prisma generate + migrate
Write-Host ""
Write-Host "🗄️  Prisma generate..." -ForegroundColor Cyan
npx prisma generate
if ($LASTEXITCODE -ne 0) { Write-Host "❌ Prisma generate xato!" -ForegroundColor Red; exit 1 }

Write-Host ""
Write-Host "🗄️  Ma'lumotlar bazasi migratsiya..." -ForegroundColor Cyan
npx prisma migrate dev --name init
if ($LASTEXITCODE -ne 0) {
    Write-Host "⚠️  Migratsiya xatosi — DB allaqachon mavjud bo'lishi mumkin, davom ettirilmoqda..." -ForegroundColor Yellow
}

# 5. Seed
Write-Host ""
Write-Host "🌱 Ma'lumotlar bazasiga seed ma'lumotlar qo'shilmoqda..." -ForegroundColor Cyan
npm run prisma:seed
if ($LASTEXITCODE -ne 0) { Write-Host "⚠️  Seed xatosi (ma'lumotlar allaqachon mavjud bo'lishi mumkin)" -ForegroundColor Yellow }

Write-Host ""
Write-Host "  ✅ Setup yakunlandi!" -ForegroundColor Green
Write-Host ""
Write-Host "  Keyingi qadamlar:" -ForegroundColor White
Write-Host "  ─────────────────────────────────────────────" -ForegroundColor DarkGray
Write-Host "  Backend:   npm run start:dev" -ForegroundColor Yellow
Write-Host "  Frontend:  cd frontend && npm run dev" -ForegroundColor Yellow
Write-Host ""
Write-Host "  🌐 Frontend:  http://localhost:5173" -ForegroundColor Cyan
Write-Host "  🔌 Backend:   http://localhost:3000/api" -ForegroundColor Cyan
Write-Host "  📚 Swagger:   http://localhost:3000/api/docs" -ForegroundColor Cyan
Write-Host ""
Write-Host "  👤 Admin:     admin@cafe.com  /  Admin@123456" -ForegroundColor Magenta
Write-Host "  👤 User:      user@cafe.com   /  User@123456" -ForegroundColor Magenta
Write-Host "  ─────────────────────────────────────────────" -ForegroundColor DarkGray
Write-Host ""
