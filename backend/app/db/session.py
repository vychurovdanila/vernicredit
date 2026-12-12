# -*- coding: utf-8 -*-
"""Engine и SessionLocal. Адрес БД берётся из настроек приложения."""

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings

DATABASE_URL = settings.DATABASE_URL

# Для SQLite нужен check_same_thread=False, для остальных БД этот параметр не передаём.
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, connect_args=connect_args, future=True)
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False, future=True)
