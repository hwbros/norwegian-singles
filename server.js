/**
 * Norwegian Singles Method - Cloud Deployment Version
 * 
 * Railway / Render / Fly.io 배포용
 * 
 * 환경 변수:
 * - SESSION_SECRET: 세션 암호화 키 (필수)
 * - PORT: 서버 포트 (자동 설정됨)
 */

const express = require('express');
const session = require('express-session');
const cors = require('cors');
const path = require('path');
const { GarminConnect } = require('garmin-connect');

const app = express();
const PORT = process.env.PORT || 3000;

// Trust proxy for Railway/Render
app.set('trust proxy', 1);

// 미들웨어
app.use(cors({
  origin: true,
  credentials: true
}));
app.use(express.json());
app.use(express.static('public'));
app.use(session({
  secret: process.env.SESSION_SECRET || 'norwegian-singles-' + Math.random().toString(36),
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000
  }
}));

// Garmin 클라이언트 저장소
const garminClients = new Map();

// 주기적 클린업 (메모리 관리)
setInterval(() => {
  const now = Date.now();
  for (const [key, data] of garminClients.entries()) {
    if (now - data.lastAccess > 3600000) { // 1시간 미접속시 제거
      garminClients.delete(key);
    }
  }
}, 600000); // 10분마다 체크

// ===== API =====

app.post('/api/garmin/login', async (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({ error: '이메일과 비밀번호를 입력하세요.' });
  }

  try {
    const GC = new GarminConnect();
    await GC.login(email, password);
    
    req.session.garminLoggedIn = true;
    req.session.garminEmail = email;
    
    garminClients.set(req.session.id, { client: GC, lastAccess: Date.now() });
    
    let userProfile = {};
    try {
      userProfile = await GC.getUserProfile();
    } catch (e) {
      console.log('프로필 조회 실패 (무시)');
    }
    
    res.json({ 
      success: true, 
      user: {
        displayName: userProfile.displayName || email.split('@')[0],
        email: email
      }
    });
  } catch (error) {
    console.error('Garmin 로그인 에러:', error.message);
    res.status(401).json({ 
      error: 'Garmin Connect 로그인 실패. 이메일과 비밀번호를 확인하세요.'
    });
  }
});

app.get('/api/garmin/status', (req, res) => {
  const clientData = garminClients.get(req.session.id);
  if (req.session.garminLoggedIn && clientData) {
    clientData.lastAccess = Date.now();
    res.json({ loggedIn: true, email: req.session.garminEmail });
  } else {
    res.json({ loggedIn: false });
  }
});

app.post('/api/garmin/logout', (req, res) => {
  garminClients.delete(req.session.id);
  req.session.destroy();
  res.json({ success: true });
});

app.get('/api/garmin/activities', async (req, res) => {
  const clientData = garminClients.get(req.session.id);
  
  if (!clientData) {
    return res.status(401).json({ error: 'Garmin Connect에 로그인하세요.' });
  }

  const GC = clientData.client;
  clientData.lastAccess = Date.now();

  try {
    const limit = parseInt(req.query.limit) || 14;
    const activities = await GC.getActivities(0, limit);
    
    const runningActivities = activities.filter(a => 
      a.activityType?.typeKey?.includes('running') ||
      a.activityType?.typeKey === 'treadmill_running'
    );

    const formatted = runningActivities.map(a => ({
      id: a.activityId,
      date: new Date(a.startTimeLocal).toISOString().split('T')[0],
      name: a.activityName || 'Running',
      type: classifyType(a),
      subType: classifySubType(a),
      duration: Math.round(a.duration / 60),
      distance: (a.distance / 1000).toFixed(2),
      avgPace: formatPace(a.averageSpeed),
      avgHR: a.averageHR || null,
      maxHR: a.maxHR || null,
      calories: a.calories || null,
      isTreadmill: a.activityType?.typeKey === 'treadmill_running',
      needsPaceCorrection: a.activityType?.typeKey === 'treadmill_running'
    }));

    res.json({ success: true, activities: formatted });
  } catch (error) {
    console.error('활동 조회 에러:', error.message);
    
    // 세션 만료시 재로그인 요청
    if (error.message?.includes('401') || error.message?.includes('unauthorized')) {
      garminClients.delete(req.session.id);
      req.session.garminLoggedIn = false;
      return res.status(401).json({ error: '세션이 만료되었습니다. 다시 로그인하세요.' });
    }
    
    res.status(500).json({ error: '활동을 가져오는 중 오류가 발생했습니다.' });
  }
});

// 헬퍼 함수
function classifyType(a) {
  const duration = a.duration / 60;
  const avgHR = a.averageHR;
  const maxHR = a.maxHR || 190;
  const hrPercent = avgHR ? (avgHR / maxHR) * 100 : 0;
  
  if (duration >= 85) return 'long';
  if (hrPercent < 72) return 'easy';
  
  const name = (a.activityName || '').toLowerCase();
  if (hrPercent >= 75 && hrPercent <= 90) {
    if (name.includes('interval') || name.includes('tempo') || 
        name.includes('threshold') || name.includes('sub') ||
        name.includes('workout') || name.includes('quality')) {
      return 'sub-t';
    }
  }
  
  return 'easy';
}

function classifySubType(a) {
  if (classifyType(a) !== 'sub-t') return null;
  
  const name = (a.activityName || '').toLowerCase();
  const duration = a.duration / 60;
  
  if (name.includes('1000') || name.includes('1k') || name.includes('short')) return 'short';
  if (name.includes('2000') || name.includes('2k') || name.includes('medium')) return 'medium';
  if (name.includes('10min') || name.includes('long') || name.includes('cruise')) return 'long';
  
  if (duration < 40) return 'short';
  if (duration < 55) return 'medium';
  return 'long';
}

function formatPace(speed) {
  if (!speed || speed === 0) return 'N/A';
  const pace = 1000 / speed;
  const min = Math.floor(pace / 60);
  const sec = Math.round(pace % 60);
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

// 프론트엔드
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║         Norwegian Singles Method - Cloud Server            ║
╠════════════════════════════════════════════════════════════╣
║  Server running on port ${PORT}                               ║
║  Ready for connections!                                    ║
╚════════════════════════════════════════════════════════════╝
  `);
});

module.exports = app;
