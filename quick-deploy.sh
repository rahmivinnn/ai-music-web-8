#!/bin/bash

# 🚀 Quick Deploy Script untuk AI Music Web
# Script ini membantu deploy aplikasi ke berbagai platform dengan mudah

set -e

# Warna untuk output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Fungsi untuk logging
log_info() {
    echo -e "${BLUE}ℹ${NC} $1"
}

log_success() {
    echo -e "${GREEN}✅${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

log_error() {
    echo -e "${RED}❌${NC} $1"
}

log_title() {
    echo -e "\n${CYAN}🚀 $1${NC}\n"
}

# Fungsi untuk mengecek command
check_command() {
    if command -v $1 &> /dev/null; then
        return 0
    else
        return 1
    fi
}

# Fungsi untuk install command jika belum ada
install_if_missing() {
    local cmd=$1
    local install_cmd=$2
    
    if ! check_command $cmd; then
        log_warning "$cmd tidak ditemukan. Installing..."
        eval $install_cmd
        log_success "$cmd berhasil diinstall!"
    else
        log_success "$cmd sudah terinstall ✓"
    fi
}

# Fungsi untuk build project
build_project() {
    log_info "Building project..."
    
    if [ ! -f "package.json" ]; then
        log_error "package.json tidak ditemukan. Pastikan Anda berada di root project."
        exit 1
    fi
    
    # Install dependencies
    log_info "Installing dependencies..."
    npm ci
    
    # Build project
    log_info "Building application..."
    npm run build
    
    if [ ! -d "dist" ]; then
        log_error "Build gagal. Folder dist tidak ditemukan."
        exit 1
    fi
    
    log_success "Build berhasil!"
}

# Fungsi deploy ke Vercel
deploy_vercel() {
    log_title "Deploying to Vercel"
    
    install_if_missing "vercel" "npm install -g vercel"
    
    if [ "$1" = "prod" ]; then
        vercel --prod
    else
        vercel
    fi
    
    log_success "Deploy ke Vercel berhasil!"
}

# Fungsi deploy ke Netlify
deploy_netlify() {
    log_title "Deploying to Netlify"
    
    install_if_missing "netlify" "npm install -g netlify-cli"
    
    if [ "$1" = "prod" ]; then
        netlify deploy --prod
    else
        netlify deploy
    fi
    
    log_success "Deploy ke Netlify berhasil!"
}

# Fungsi deploy ke Railway
deploy_railway() {
    log_title "Deploying to Railway"
    
    install_if_missing "railway" "npm install -g @railway/cli"
    
    railway up
    
    log_success "Deploy ke Railway berhasil!"
}

# Fungsi deploy ke Firebase
deploy_firebase() {
    log_title "Deploying to Firebase"
    
    install_if_missing "firebase" "npm install -g firebase-tools"
    
    if [ ! -f "firebase.json" ]; then
        log_warning "firebase.json tidak ditemukan. Initializing Firebase..."
        firebase init hosting
    fi
    
    firebase deploy
    
    log_success "Deploy ke Firebase berhasil!"
}

# Fungsi deploy dengan Docker
deploy_docker() {
    log_title "Deploying with Docker"
    
    if ! check_command "docker"; then
        log_error "Docker tidak ditemukan. Silakan install Docker terlebih dahulu."
        exit 1
    fi
    
    if ! check_command "docker-compose"; then
        log_error "Docker Compose tidak ditemukan. Silakan install Docker Compose terlebih dahulu."
        exit 1
    fi
    
    log_info "Building dan starting containers..."
    docker-compose up -d --build
    
    log_info "Waiting for services to start..."
    sleep 10
    
    log_info "Checking service health..."
    docker-compose ps
    
    log_success "Docker deployment berhasil!"
    log_info "Aplikasi berjalan di: http://localhost:8080"
}

# Fungsi untuk menampilkan help
show_help() {
    echo -e "${CYAN}🚀 AI Music Web Quick Deploy Script${NC}"
    echo ""
    echo "Usage: $0 [PLATFORM] [OPTIONS]"
    echo ""
    echo "Platforms:"
    echo "  vercel     Deploy ke Vercel"
    echo "  netlify    Deploy ke Netlify"
    echo "  railway    Deploy ke Railway"
    echo "  firebase   Deploy ke Firebase Hosting"
    echo "  docker     Deploy dengan Docker Compose"
    echo ""
    echo "Options:"
    echo "  --prod     Deploy ke production (untuk Vercel/Netlify)"
    echo "  --skip-build  Skip build process"
    echo "  --help     Tampilkan help ini"
    echo ""
    echo "Examples:"
    echo "  $0 vercel"
    echo "  $0 netlify --prod"
    echo "  $0 docker"
    echo "  $0 railway"
}

# Fungsi untuk interactive mode
interactive_mode() {
    log_title "AI Music Web Interactive Deploy"
    
    echo "Pilih platform deployment:"
    echo "1. 🔷 Vercel (Recommended untuk Frontend)"
    echo "2. 🟢 Netlify (Great untuk JAMstack)"
    echo "3. 🚂 Railway (Full-Stack dengan Database)"
    echo "4. 🔥 Firebase (Google Cloud)"
    echo "5. 🐳 Docker (Self-hosted)"
    echo ""
    read -p "Masukkan pilihan (1-5): " choice
    
    case $choice in
        1)
            read -p "Deploy ke production? (y/N): " prod
            if [[ $prod =~ ^[Yy]$ ]]; then
                deploy_vercel "prod"
            else
                deploy_vercel
            fi
            ;;
        2)
            read -p "Deploy ke production? (y/N): " prod
            if [[ $prod =~ ^[Yy]$ ]]; then
                deploy_netlify "prod"
            else
                deploy_netlify
            fi
            ;;
        3)
            deploy_railway
            ;;
        4)
            deploy_firebase
            ;;
        5)
            deploy_docker
            ;;
        *)
            log_error "Pilihan tidak valid!"
            exit 1
            ;;
    esac
}

# Main script
main() {
    # Parse arguments
    PLATFORM=""
    PROD_MODE=false
    SKIP_BUILD=false
    
    while [[ $# -gt 0 ]]; do
        case $1 in
            --help)
                show_help
                exit 0
                ;;
            --prod)
                PROD_MODE=true
                shift
                ;;
            --skip-build)
                SKIP_BUILD=true
                shift
                ;;
            vercel|netlify|railway|firebase|docker)
                PLATFORM=$1
                shift
                ;;
            *)
                log_error "Unknown option: $1"
                show_help
                exit 1
                ;;
        esac
    done
    
    # Check Node.js version
    if check_command "node"; then
        NODE_VERSION=$(node --version)
        log_success "Node.js version: $NODE_VERSION"
    else
        log_error "Node.js tidak ditemukan. Silakan install Node.js terlebih dahulu."
        exit 1
    fi
    
    # Build project (unless skipped)
    if [ "$SKIP_BUILD" = false ]; then
        build_project
    else
        log_warning "Skipping build process..."
    fi
    
    # Deploy based on platform
    if [ -z "$PLATFORM" ]; then
        interactive_mode
    else
        case $PLATFORM in
            vercel)
                if [ "$PROD_MODE" = true ]; then
                    deploy_vercel "prod"
                else
                    deploy_vercel
                fi
                ;;
            netlify)
                if [ "$PROD_MODE" = true ]; then
                    deploy_netlify "prod"
                else
                    deploy_netlify
                fi
                ;;
            railway)
                deploy_railway
                ;;
            firebase)
                deploy_firebase
                ;;
            docker)
                deploy_docker
                ;;
        esac
    fi
    
    log_success "🎉 Deployment completed successfully!"
    log_info "Your AI Music Web app is now live!"
}

# Handle errors
trap 'log_error "Script failed at line $LINENO"' ERR

# Run main function
main "$@"