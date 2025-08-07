#!/bin/bash

set -e

echo "🚀 Starting Healthcare AI Scheduler Deployment"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
PROJECT_NAME="healthcare-ai-scheduler"
DOCKER_IMAGE="$PROJECT_NAME:latest"
BACKUP_DIR="./backups"

# Functions
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check prerequisites
check_prerequisites() {
    log_info "Checking prerequisites..."
    
    if ! command -v docker &> /dev/null; then
        log_error "Docker is not installed"
        exit 1
    fi
    
    if ! command -v docker-compose &> /dev/null; then
        log_error "Docker Compose is not installed"
        exit 1
    fi
    
    if [ ! -f ".env" ]; then
        log_error ".env file not found"
        exit 1
    fi
    
    log_info "Prerequisites check passed ✅"
}

# Create backup
create_backup() {
    log_info "Creating database backup..."
    
    mkdir -p "$BACKUP_DIR"
    BACKUP_FILE="$BACKUP_DIR/backup_$(date +%Y%m%d_%H%M%S).sql"
    
    if docker-compose exec -T db pg_dump -U postgres healthcare_scheduler > "$BACKUP_FILE" 2>/dev/null; then
        log_info "Database backup created: $BACKUP_FILE ✅"
    else
        log_warn "Database backup failed (this is normal for first deployment)"
    fi
}

# Build and deploy
deploy() {
    log_info "Building Docker image..."
    docker build -t "$DOCKER_IMAGE" .
    
    log_info "Starting services..."
    docker-compose down --remove-orphans
    docker-compose up -d
    
    log_info "Waiting for services to be ready..."
    sleep 30
    
    # Check health
    if curl -f http://localhost:3000/health > /dev/null 2>&1; then
        log_info "Health check passed ✅"
    else
        log_error "Health check failed ❌"
        docker-compose logs app
        exit 1
    fi
    
    log_info "Running database setup..."
    docker-compose exec app npm run setup
}

# Main deployment process
main() {
    log_info "Healthcare AI Scheduler Deployment Started"
    
    check_prerequisites
    create_backup
    deploy
    
    log_info "🎉 Deployment completed successfully!"
    log_info "Application is running at: http://localhost:3000"
    log_info "n8n is running at: http://localhost:5678 (admin/password)"
    
    echo ""
    echo "Next steps:"
    echo "1. Configure your API keys in the .env file"
    echo "2. Set up n8n workflows at http://localhost:5678"
    echo "3. Configure your Vapi assistant"
    echo "4. Test the voice interface"
}

# Run main function
main "$@"
