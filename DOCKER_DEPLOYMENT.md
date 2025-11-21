# TrainTicketConnect - Docker Deployment Guide

## Quick Start

### Development Environment
```bash
# Windows
scripts\dev-setup.bat

# Linux/Mac  
chmod +x scripts/dev-setup.sh
./scripts/dev-setup.sh
```

### Manual Setup
```bash
# 1. Copy environment file
cp .env.docker.example .env.docker
# Edit .env.docker with your settings

# 2. Start development environment (includes pgAdmin)
COMPOSE_PROFILES=development docker-compose --env-file .env.docker up --build -d

# 3. Run migrations and seed data
docker-compose exec app npm run db:push
docker-compose exec app npm run db:seed
```

## Production Deployment

### 1. Environment Configuration
```bash
# Copy and configure production environment
cp .env.docker .env.production
# Edit .env.production with production values:
# - Strong passwords
# - Real email credentials  
# - Production domain
# - SSL certificates
```

### 2. SSL Setup (Production)
```bash
# Place SSL certificates in docker/ssl/
mkdir -p docker/ssl
cp your-cert.pem docker/ssl/cert.pem
cp your-key.pem docker/ssl/key.pem
```

### 3. Start Production Environment
```bash
# Start with Nginx reverse proxy
COMPOSE_PROFILES=production docker-compose --env-file .env.production up --build -d

# Run migrations
docker-compose exec app npm run db:migrate

# (Optional) Seed with production data
docker-compose exec app npm run db:seed
```

## Service URLs

| Service | Development | Production |
|---------|-------------|------------|
| Application | http://localhost:3000 | http://your-domain.com |
| Database | localhost:5433 | Internal only |
| pgAdmin | http://localhost:8080 | Development only |

## Container Management

### View Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f app
docker-compose logs -f postgres
```

### Database Operations
```bash
# Connect to database
docker-compose exec postgres psql -U postgres -d trainticket

# Backup database
docker-compose exec postgres pg_dump -U postgres trainticket > backup.sql

# Restore database
docker-compose exec -T postgres psql -U postgres trainticket < backup.sql
```

### Container Shell Access
```bash
# Access app container
docker-compose exec app bash

# Access database container
docker-compose exec postgres bash
```

### Health Checks
```bash
# Check container health
docker-compose ps

# App health endpoint
curl http://localhost:3000/api/health
```

## Scaling & Updates

### Update Application
```bash
# Pull latest changes
git pull origin main

# Rebuild and restart
docker-compose --env-file .env.docker up --build -d app

# Run any new migrations
docker-compose exec app npm run db:migrate
```

### Scale Application (Multiple Instances)
```bash
# Scale app to 3 instances
docker-compose up --scale app=3 -d
```

## Troubleshooting

### Common Issues

1. **Port Conflicts**
   ```bash
   # Change ports in .env.docker
   APP_PORT=3001
   DB_PORT=5434
   ```

2. **Database Connection Failed**
   ```bash
   # Check database is running
   docker-compose ps postgres
   
   # View database logs
   docker-compose logs postgres
   ```

3. **Permission Issues**
   ```bash
   # Fix volume permissions
   sudo chown -R 1000:1000 volumes/
   ```

4. **Out of Disk Space**
   ```bash
   # Clean up Docker
   docker system prune -a --volumes
   ```

### Reset Everything
```bash
# Stop and remove all containers, volumes, and networks
docker-compose down -v --remove-orphans

# Remove images
docker-compose down --rmi all

# Start fresh
docker-compose --env-file .env.docker up --build -d
```

## Security Considerations

### Production Checklist
- [ ] Change all default passwords
- [ ] Use strong JWT secrets
- [ ] Configure CORS origins properly
- [ ] Set up SSL certificates
- [ ] Enable firewall rules
- [ ] Use secrets management
- [ ] Regular security updates
- [ ] Database backups
- [ ] Monitor logs

### Environment Variables Security
```bash
# Never commit .env files to git
echo ".env*" >> .gitignore

# Use Docker secrets in production
docker secret create jwt_secret jwt_secret.txt
```

## Monitoring & Maintenance

### Log Rotation
```bash
# Configure Docker log rotation in daemon.json
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "3"
  }
}
```

### Backup Strategy
```bash
# Automated daily backups
0 2 * * * docker-compose exec postgres pg_dump -U postgres trainticket | gzip > /backups/trainticket-$(date +%Y%m%d).sql.gz
```