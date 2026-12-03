from sqlmodel import create_engine, Session, SQLModel
import redis
import os

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+psycopg2://postgres:123456@localhost:5432/weather_db")

try:
    engine = create_engine(DATABASE_URL, echo=False)
    with engine.connect() as conn:
        pass
except Exception as e:
    print(f"[DB] PostgreSQL unavailable ({e}). Falling back to SQLite.")
    db_file = os.path.join(os.path.dirname(__file__), "weather_db.sqlite")
    DATABASE_URL = f"sqlite:///{db_file}"
    engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False}, echo=False)

# Hàm khởi tạo tạo bảng tự động
def init_db():
    SQLModel.metadata.create_all(engine)

# Hàm Dependency cung cấp Session cho các route FastAPI
def get_session():
    with Session(engine) as session:
        yield session

class _InMemoryRedis:
    def __init__(self):
        self._store = {}
    def get(self, key):
        return self._store.get(str(key))
    def setex(self, key, time, value):
        self._store[str(key)] = str(value)
    def set(self, key, value, ex=None):
        self._store[str(key)] = str(value)
    def delete(self, key):
        self._store.pop(str(key), None)

try:
    _real_redis = redis.Redis(host=os.getenv("REDIS_HOST", "localhost"), port=int(os.getenv("REDIS_PORT", 6379)), db=0, decode_responses=True)
    _real_redis.ping()
    redis_client = _real_redis
except Exception:
    print("[REDIS] Redis server unavailable. Falling back to in-memory session store.")
    redis_client = _InMemoryRedis()
