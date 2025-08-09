# 🚀 Quick Deploy Script untuk AI Music Web (PowerShell)
# Script ini membantu deploy aplikasi ke berbagai platform dengan mudah

param(
    [Parameter(Position=0)]
    [ValidateSet('vercel', 'netlify', 'railway', 'firebase', 'docker', '')]
    [string]$Platform = '',
    
    [switch]$Prod,
    [switch]$SkipBuild,
    [switch]$Help
)

# Fungsi untuk logging dengan warna
function Write-Info {
    param([string]$Message)
    Write-Host "ℹ $Message" -ForegroundColor Blue
}

function Write-Success {
    param([string]$Message)
    Write-Host "✅ $Message" -ForegroundColor Green
}

function Write-Warning {
    param([string]$Message)
    Write-Host "⚠ $Message" -ForegroundColor Yellow
}

function Write-Error {
    param([string]$Message)
    Write-Host "❌ $Message" -ForegroundColor Red
}

function Write-Title {
    param([string]$Message)
    Write-Host ""
    Write-Host "🚀 $Message" -ForegroundColor Cyan
    Write-Host ""
}

# Fungsi untuk mengecek command
function Test-Command {
    param([string]$Command)
    
    try {
        Get-Command $Command -ErrorAction Stop | Out-Null
        return $true
    }
    catch {
        return $false
    }
}

# Fungsi untuk install command jika belum ada
function Install-IfMissing {
    param(
        [string]$Command,
        [string]$InstallCommand
    )
    
    if (-not (Test-Command $Command)) {
        Write-Warning "$Command tidak ditemukan. Installing..."
        Invoke-Expression $InstallCommand
        Write-Success "$Command berhasil diinstall!"
    }
    else {
        Write-Success "$Command sudah terinstall ✓"
    }
}

# Fungsi untuk build project
function Build-Project {
    Write-Info "Building project..."
    
    if (-not (Test-Path "package.json")) {
        Write-Error "package.json tidak ditemukan. Pastikan Anda berada di root project."
        exit 1
    }
    
    # Install dependencies
    Write-Info "Installing dependencies..."
    npm ci
    
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Failed to install dependencies"
        exit 1
    }
    
    # Build project
    Write-Info "Building application..."
    npm run build
    
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Build failed"
        exit 1
    }
    
    if (-not (Test-Path "dist")) {
        Write-Error "Build gagal. Folder dist tidak ditemukan."
        exit 1
    }
    
    Write-Success "Build berhasil!"
}

# Fungsi deploy ke Vercel
function Deploy-Vercel {
    param([bool]$IsProduction = $false)
    
    Write-Title "Deploying to Vercel"
    
    Install-IfMissing "vercel" "npm install -g vercel"
    
    if ($IsProduction) {
        vercel --prod
    }
    else {
        vercel
    }
    
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Deploy ke Vercel berhasil!"
    }
    else {
        Write-Error "Deploy ke Vercel gagal!"
        exit 1
    }
}

# Fungsi deploy ke Netlify
function Deploy-Netlify {
    param([bool]$IsProduction = $false)
    
    Write-Title "Deploying to Netlify"
    
    Install-IfMissing "netlify" "npm install -g netlify-cli"
    
    if ($IsProduction) {
        netlify deploy --prod
    }
    else {
        netlify deploy
    }
    
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Deploy ke Netlify berhasil!"
    }
    else {
        Write-Error "Deploy ke Netlify gagal!"
        exit 1
    }
}

# Fungsi deploy ke Railway
function Deploy-Railway {
    Write-Title "Deploying to Railway"
    
    Install-IfMissing "railway" "npm install -g @railway/cli"
    
    railway up
    
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Deploy ke Railway berhasil!"
    }
    else {
        Write-Error "Deploy ke Railway gagal!"
        exit 1
    }
}

# Fungsi deploy ke Firebase
function Deploy-Firebase {
    Write-Title "Deploying to Firebase"
    
    Install-IfMissing "firebase" "npm install -g firebase-tools"
    
    if (-not (Test-Path "firebase.json")) {
        Write-Warning "firebase.json tidak ditemukan. Initializing Firebase..."
        firebase init hosting
    }
    
    firebase deploy
    
    if ($LASTEXITCODE -eq 0) {
        Write-Success "Deploy ke Firebase berhasil!"
    }
    else {
        Write-Error "Deploy ke Firebase gagal!"
        exit 1
    }
}

# Fungsi deploy dengan Docker
function Deploy-Docker {
    Write-Title "Deploying with Docker"
    
    if (-not (Test-Command "docker")) {
        Write-Error "Docker tidak ditemukan. Silakan install Docker terlebih dahulu."
        exit 1
    }
    
    if (-not (Test-Command "docker-compose")) {
        Write-Error "Docker Compose tidak ditemukan. Silakan install Docker Compose terlebih dahulu."
        exit 1
    }
    
    Write-Info "Building dan starting containers..."
    docker-compose up -d --build
    
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Docker deployment gagal!"
        exit 1
    }
    
    Write-Info "Waiting for services to start..."
    Start-Sleep -Seconds 10
    
    Write-Info "Checking service health..."
    docker-compose ps
    
    Write-Success "Docker deployment berhasil!"
    Write-Info "Aplikasi berjalan di: http://localhost:8080"
}

# Fungsi untuk menampilkan help
function Show-Help {
    Write-Host "🚀 AI Music Web Quick Deploy Script" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Usage: .\quick-deploy.ps1 [PLATFORM] [OPTIONS]"
    Write-Host ""
    Write-Host "Platforms:"
    Write-Host "  vercel     Deploy ke Vercel"
    Write-Host "  netlify    Deploy ke Netlify"
    Write-Host "  railway    Deploy ke Railway"
    Write-Host "  firebase   Deploy ke Firebase Hosting"
    Write-Host "  docker     Deploy dengan Docker Compose"
    Write-Host ""
    Write-Host "Options:"
    Write-Host "  -Prod      Deploy ke production (untuk Vercel/Netlify)"
    Write-Host "  -SkipBuild Skip build process"
    Write-Host "  -Help      Tampilkan help ini"
    Write-Host ""
    Write-Host "Examples:"
    Write-Host "  .\quick-deploy.ps1 vercel"
    Write-Host "  .\quick-deploy.ps1 netlify -Prod"
    Write-Host "  .\quick-deploy.ps1 docker"
    Write-Host "  .\quick-deploy.ps1 railway"
}

# Fungsi untuk interactive mode
function Start-InteractiveMode {
    Write-Title "AI Music Web Interactive Deploy"
    
    Write-Host "Pilih platform deployment:"
    Write-Host "1. 🔷 Vercel (Recommended untuk Frontend)"
    Write-Host "2. 🟢 Netlify (Great untuk JAMstack)"
    Write-Host "3. 🚂 Railway (Full-Stack dengan Database)"
    Write-Host "4. 🔥 Firebase (Google Cloud)"
    Write-Host "5. 🐳 Docker (Self-hosted)"
    Write-Host ""
    
    $choice = Read-Host "Masukkan pilihan (1-5)"
    
    switch ($choice) {
        "1" {
            $prodChoice = Read-Host "Deploy ke production? (y/N)"
            if ($prodChoice -eq "y" -or $prodChoice -eq "Y") {
                Deploy-Vercel -IsProduction $true
            }
            else {
                Deploy-Vercel -IsProduction $false
            }
        }
        "2" {
            $prodChoice = Read-Host "Deploy ke production? (y/N)"
            if ($prodChoice -eq "y" -or $prodChoice -eq "Y") {
                Deploy-Netlify -IsProduction $true
            }
            else {
                Deploy-Netlify -IsProduction $false
            }
        }
        "3" {
            Deploy-Railway
        }
        "4" {
            Deploy-Firebase
        }
        "5" {
            Deploy-Docker
        }
        default {
            Write-Error "Pilihan tidak valid!"
            exit 1
        }
    }
}

# Main script
function Main {
    # Show help if requested
    if ($Help) {
        Show-Help
        return
    }
    
    # Check Node.js version
    if (Test-Command "node") {
        $nodeVersion = node --version
        Write-Success "Node.js version: $nodeVersion"
    }
    else {
        Write-Error "Node.js tidak ditemukan. Silakan install Node.js terlebih dahulu."
        exit 1
    }
    
    # Build project (unless skipped)
    if (-not $SkipBuild) {
        Build-Project
    }
    else {
        Write-Warning "Skipping build process..."
    }
    
    # Deploy based on platform
    if ([string]::IsNullOrEmpty($Platform)) {
        Start-InteractiveMode
    }
    else {
        switch ($Platform) {
            "vercel" {
                Deploy-Vercel -IsProduction $Prod
            }
            "netlify" {
                Deploy-Netlify -IsProduction $Prod
            }
            "railway" {
                Deploy-Railway
            }
            "firebase" {
                Deploy-Firebase
            }
            "docker" {
                Deploy-Docker
            }
        }
    }
    
    Write-Success "🎉 Deployment completed successfully!"
    Write-Info "Your AI Music Web app is now live!"
}

# Error handling
trap {
    Write-Error "Script failed: $($_.Exception.Message)"
    exit 1
}

# Run main function
Main