<<<<<<< HEAD
# 🏥 Healthcare AI Scheduler

> AI-powered appointment scheduling system with voice interface and smart notifications

[![Node.js Version](https://img.shields.io/badge/node-%3E%3D16.0.0-brightgreen.svg)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Docker](https://img.shields.io/badge/docker-supported-blue.svg)](https://www.docker.com/)

## 🚀 Features

- **🎤 Voice Interface**: Natural language appointment booking using OpenAI
- **📱 Smart Notifications**: SMS and email confirmations with free tier options
- **🤖 AI Processing**: Intelligent appointment extraction and scheduling
- **📊 Real-time Dashboard**: Monitor appointments and system health
- **🔄 Automated Reminders**: Scheduled notifications for upcoming appointments
- **🌐 RESTful API**: Complete API for integrations
- **🐳 Docker Ready**: Easy deployment with Docker Compose
- **🆓 Free Tier Support**: Works with free services (Supabase, OpenAI, EmailJS)

## 📋 Prerequisites

- **Node.js** (v16 or higher)
- **PostgreSQL** (or free Supabase account)
- **OpenAI API Key** (free $5 credit available)

## 🛠️ Quick Start

### 1. Clone and Setup
```bash
git clone <your-repo-url>
cd healthcare-ai-scheduler
npm install
```

### 2. Environment Configuration
```bash
# Copy environment template
cp .env.example .env

# Edit .env with your API keys
nano .env
```

### 3. Database Setup
```bash
# Initialize database and create tables
npm run setup
```

### 4. Start Development Server
```bash
# Start with auto-reload
npm run dev

# Or start in mock mode (no external API calls)
npm run mock
```

Visit: `http://localhost:3000`

## 🔑 API Keys Setup

### Free Services (No Credit Card Required)

#### 1. OpenAI (Free $5 Credit)
1. Go to [platform.openai.com](https://platform.openai.com)
2. Sign up with email
3. Generate API key
4. Add to `.env`: `OPENAI_API_KEY=sk-your-key`

#### 2. Supabase (Free Database)
1. Go to [supabase.com](https://supabase.com)
2. Create new project
3. Get connection string from Settings → Database
4. Add to `.env`: `DATABASE_URL=postgresql://...`

#### 3. EmailJS (Free Email Service)
1. Go to [emailjs.com](https://emailjs.com)
2. Create service (200 emails/month free)
3. Add to `.env`:
   ```
   EMAILJS_SERVICE_ID=your_service_id
   EMAILJS_TEMPLATE_ID=your_template_id
   EMAILJS_USER_ID=your_user_id
   ```

## 📡 API Endpoints

### Core Endpoints
- `GET /health` - System health check
- `GET /api/doctors` - List all doctors
- `GET /api/appointments` - Get appointments
- `POST /api/appointments` - Book new appointment

### Webhook Endpoints
- `POST /webhook/vapi` - Voice AI webhook
- `POST /webhook/appointment` - n8n integration

## 🧪 Testing

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test file
npm test -- --testPathPattern=api.test.js
```

## 🐳 Docker Deployment

### Development
```bash
# Start all services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f app
```

### Production
```bash
# Build and deploy
./deploy.sh

# Or manually
docker-compose -f docker-compose.prod.yml up -d
```

## 📊 Monitoring

### Health Check
```bash
curl http://localhost:3000/health
```

### Database Stats
The health endpoint provides:
- Database connection status
- Service configuration
- Performance metrics
- Connection pool info

## 🔧 Configuration Options

### Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `NODE_ENV` | Environment mode | No | `development` |
| `PORT` | Server port | No | `3000` |
| `DATABASE_URL` | PostgreSQL connection | Yes | - |
| `OPENAI_API_KEY` | OpenAI API key | Yes | - |
| `MOCK_SERVICES` | Enable mock mode | No | `false` |
| `LOG_LEVEL` | Logging level | No | `info` |

### Service Configuration

#### Mock Mode (Free Testing)
```bash
# Enable mock services
export MOCK_SERVICES=true
npm run dev
```

This enables:
- Console-based notifications
- Dummy AI responses
- Local voice recognition
- No external API calls

## 🚀 Deployment Options

### 1. Railway (Recommended for beginners)
```bash
npm install -g @railway/cli
railway login
railway up
```

### 2. Render.com
1. Connect GitHub repository
2. Use included `render.yaml`
3. Set environment variables

### 3. Digital Ocean/AWS
1. Use Docker containers
2. Configure load balancer
3. Set environment variables

## 🤝 Voice Interface Usage

### Example Voice Commands
- *"I need to book an appointment with Dr. Johnson next Tuesday at 2 PM"*
- *"Schedule me for a checkup tomorrow morning"*
- *"Cancel my appointment on Friday"*
- *"What appointments do I have this week?"*

### Voice Flow
1. User clicks microphone button
2. Browser captures speech
3. Text sent to OpenAI for processing
4. AI extracts appointment details
5. System books appointment
6. Confirmation sent via SMS/email

## 🔍 Troubleshooting

### Common Issues

#### Database Connection Failed
```bash
# Check if PostgreSQL is running
docker-compose ps

# Restart database
docker-compose restart db

# Check connection string
echo $DATABASE_URL
```

#### OpenAI API Errors
- Verify API key is valid
- Check billing account has credits
- Ensure proper environment variable name

#### Voice Recognition Not Working
- Use Chrome/Edge browser
- Allow microphone permissions
- Check HTTPS for production

### Health Checks
```bash
# Application health
curl http://localhost:3000/health

# Database health
npm run db:health

# Run all diagnostics
npm run diagnostics
```

## 📈 Performance Optimization

### Database
- Indexes on frequently queried columns
- Connection pooling
- Query optimization

### Caching
- Redis for session data
- Application-level caching
- CDN for static assets

### Monitoring
- Health check endpoints
- Performance metrics
- Error logging

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- 📧 Email: support@healthcare-scheduler.com
- 💬 Issues: [GitHub Issues](https://github.com/yourusername/healthcare-ai-scheduler/issues)
- 📖 Docs: [Documentation](https://docs.healthcare-scheduler.com)

## 🙏 Acknowledgments

- OpenAI for AI capabilities
- Supabase for database hosting
- EmailJS for notification services
- All contributors and testers

---

**Made with ❤️ for better healthcare accessibility**
=======
# healthcare-scheduler-ai
>>>>>>> ca0434b94678ab9a95f2828deeca1d280a2f2ceb
