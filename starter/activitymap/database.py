from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker


def make_database(url: str):
    sqlite = url.startswith("sqlite")
    options = {"check_same_thread": False, "timeout": 20} if sqlite else {}
    engine = create_engine(url, connect_args=options, pool_pre_ping=True)
    if sqlite:
        engine = engine.execution_options(schema_translate_map={"activitymap": None})

        @event.listens_for(engine, "connect")
        def configure_sqlite(connection, _record):
            cursor = connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.execute("PRAGMA journal_mode=WAL")
            cursor.close()

    return engine, sessionmaker(engine, expire_on_commit=False)
