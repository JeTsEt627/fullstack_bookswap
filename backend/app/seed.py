"""Демонстрационный каталог: python -m app.seed. Пользователи регистрируются сами."""
from sqlalchemy import select
from app.database import SessionLocal, engine
from app.models import Book, PickupLocation


def main():
    try:
        with SessionLocal.begin() as db:
            location = db.scalar(select(PickupLocation).where(PickupLocation.name == 'ТЦ «Авиапарк»'))
            if location is None:
                location = PickupLocation(name='ТЦ «Авиапарк»', address='Москва, Ходынский бульвар, 4',
                                          hours='Ежедневно 10:00–22:00', description='Демонстрационный пункт BookSwap.')
                db.add(location)
                db.flush()
            for title, author, year, pages in [
                ('Мастер и Маргарита', 'Михаил Булгаков', 1967, 480),
                ('Маленький принц', 'Антуан де Сент-Экзюпери', 1943, 96),
                ('Гордость и предубеждение', 'Джейн Остин', 1813, 416),
            ]:
                exists = db.scalar(select(Book.id).where(Book.title == title, Book.author == author))
                if exists is None:
                    db.add(Book(title=title, author=author, year=year, pages=pages,
                                genre='Классика', location_id=location.id,
                                description='Книга из демонстрационного каталога для обмена между читателями.'))
        print('Демонстрационный каталог готов.')
    finally:
        engine.dispose()


if __name__ == '__main__':
    main()
