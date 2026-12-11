# Setup & Deployment Guide

## Quick Start

### Prerequisites
- Node.js 18+ 
- PostgreSQL 12+
- npm or yarn

### Backend Setup (5 minutes)

1. **Navigate to backend directory**
```bash
cd backend
```

2. **Install dependencies**
```bash
npm install
```

3. **Create .env file**
```bash
cp .env.example .env
```

4. **Configure environment variables**
Edit `.env` with your PostgreSQL connection string:
```env
DATABASE_URL=postgresql://user:password@localhost:5432/event_booking
JWT_SECRET=your_super_secret_jwt_key_here_change_in_production
NODE_ENV=development
PORT=5000
```

5. **Run database migrations**
```bash
npm run migrate
```

6. **Start development server**
```bash
npm run dev
```

The backend will be available at `http://localhost:5000`

### Frontend Setup (5 minutes)

1. **Navigate to frontend directory**
```bash
cd frontend
```

2. **Install dependencies**
```bash
npm install
```

3. **Create .env file**
```bash
cp .env.example .env
```

4. **Configure environment variables**
Edit `.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

5. **Start development server**
```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

## Testing

### Run Backend Tests
```bash
cd backend
npm test                 # Run all tests
npm run test:coverage   # Run with coverage report
```

Expected output: **29 tests passed**

### Manual Testing

1. **Register a new user**
   - Go to http://localhost:5173/register
   - Fill in name, email, password
   - Click Register

2. **Login**
   - Go to http://localhost:5173/login
   - Use your registered credentials
   - Click Login

3. **Create an admin user** (for testing admin features)
   - Connect to PostgreSQL directly
   - Run: `UPDATE users SET role = 'admin' WHERE email = 'your_email@example.com';`

4. **Create an event** (as admin)
   - Go to http://localhost:5173/admin
   - Click "Create Event"
   - Fill in event details
   - Click "Create Event"

5. **Book tickets**
   - Go to http://localhost:5173
   - Click "Book Now" on an event
   - Select number of tickets
   - Click "Confirm"

6. **View bookings**
   - Go to http://localhost:5173/bookings
   - See your bookings
   - Cancel if needed

## Database Setup

### PostgreSQL Installation

**Windows**:
1. Download from https://www.postgresql.org/download/windows/
2. Run installer
3. Remember the password for postgres user
4. Default port is 5432

**macOS**:
```bash
brew install postgresql
brew services start postgresql
```

**Linux**:
```bash
sudo apt-get install postgresql postgresql-contrib
sudo service postgresql start
```

### Create Database

```bash
psql -U postgres
CREATE DATABASE event_booking;
\q
```

### Verify Connection

```bash
psql -U postgres -d event_booking -c "SELECT version();"
```

## Production Deployment

### Backend Deployment (Heroku/Railway)

1. **Build the project**
```bash
npm run build
```

2. **Create Procfile**
```
web: npm run build && npm start
```

3. **Set environment variables on platform**
   - DATABASE_URL
   - JWT_SECRET
   - NODE_ENV=production

4. **Deploy**
```bash
git push heroku main
```

### Frontend Deployment (Vercel/Netlify)

#### Vercel
1. Connect GitHub repository
2. Set build command: `npm run build`
3. Set output directory: `dist`
4. Set environment variable: `VITE_API_URL=<your-backend-url>`
5. Deploy

#### Netlify
1. Connect GitHub repository
2. Set build command: `npm run build`
3. Set publish directory: `dist`
4. Set environment variable: `VITE_API_URL=<your-backend-url>`
5. Deploy

## Troubleshooting

### Backend Issues

**Port already in use**
```bash
# Find process using port 5000
lsof -i :5000
# Kill process
kill -9 <PID>
```

**Database connection failed**
- Verify PostgreSQL is running
- Check DATABASE_URL in .env
- Ensure database exists
- Check credentials

**Migration failed**
```bash
# Check database tables
psql -U postgres -d event_booking -c "\dt"
# Drop and recreate if needed
npm run migrate
```

### Frontend Issues

**API connection failed**
- Verify backend is running
- Check VITE_API_URL in .env
- Check browser console for errors
- Verify CORS is enabled

**Build errors**
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
npm run build
```

## Development Workflow

### Making Changes

1. **Create a feature branch**
```bash
git checkout -b feature/your-feature-name
```

2. **Make changes and test**
```bash
# Backend
cd backend
npm test

# Frontend
cd frontend
npm run build
```

3. **Commit changes**
```bash
git commit -m "feat: Your feature description"
```

4. **Push and create PR**
```bash
git push origin feature/your-feature-name
```

## Performance Optimization

### Backend
- Database queries are indexed
- Connection pooling is enabled
- Transactions prevent race conditions
- Response compression is enabled

### Frontend
- Code splitting with React Router
- Lazy loading of components
- Optimized bundle size
- Caching strategies

## Security Checklist

- [ ] Change JWT_SECRET in production
- [ ] Use HTTPS in production
- [ ] Enable CORS only for trusted domains
- [ ] Use strong database passwords
- [ ] Keep dependencies updated
- [ ] Enable rate limiting
- [ ] Use environment variables for secrets
- [ ] Validate all user inputs
- [ ] Use prepared statements (already done)

## Monitoring

### Backend Logs
```bash
# Development
npm run dev

# Production
npm start
```

### Frontend Errors
- Check browser console (F12)
- Check Network tab for API errors
- Check Application tab for localStorage

## Support

For issues or questions:
1. Check the README.md
2. Review test cases for examples
3. Check error messages in console
4. Review API documentation

## Next Steps

1. Deploy to production
2. Set up monitoring
3. Configure backups
4. Set up CI/CD pipeline
5. Monitor performance
