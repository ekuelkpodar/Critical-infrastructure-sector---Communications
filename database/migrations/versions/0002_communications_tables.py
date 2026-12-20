"""communications sector tables: spectrum_bands, best_practices

Revision ID: 7c3e0a1f5b02
Revises: d531daae1d3b
Create Date: 2026-12-19 22:00:00
"""
from alembic import op
import sqlalchemy as sa


revision = '7c3e0a1f5b02'
down_revision = 'd531daae1d3b'
branch_labels = None
depends_on = None

STATUSES = "status in ('draft','validated','reviewed','approved','published','archived')"


def _content_columns():
    return [
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('slug', sa.String(length=120), nullable=False),
        sa.Column('name', sa.String(length=300), nullable=False),
        sa.Column('category', sa.String(length=160), nullable=True),
        sa.Column('summary', sa.Text(), nullable=True),
        sa.Column('details', sa.JSON(), nullable=False),
        sa.Column('extra', sa.JSON(), nullable=False),
        sa.Column('source_refs', sa.JSON(), nullable=False),
        sa.Column('related', sa.JSON(), nullable=False),
        sa.Column('last_verified', sa.Date(), nullable=True),
        sa.Column('sector_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.String(length=20), nullable=False),
        sa.Column('classification', sa.String(length=30), nullable=False),
    ]


def _create(table: str, extra_cols: list, extra_indexes: list[str]):
    from sector_core.publication import CLASSIFICATIONS, STATUSES as ST
    status_check = "status in (" + ",".join(f"'{s}'" for s in ST) + ")"
    class_check = "classification in (" + ",".join(f"'{c}'" for c in CLASSIFICATIONS) + ")"
    op.create_table(table, *_content_columns(), *extra_cols,
                    sa.CheckConstraint(status_check, name=f'ck_{table}_status'),
                    sa.CheckConstraint(class_check, name=f'ck_{table}_classification'),
                    sa.ForeignKeyConstraint(['sector_id'], ['sectors.id']),
                    sa.PrimaryKeyConstraint('id'))
    with op.batch_alter_table(table, schema=None) as b:
        b.create_index(b.f(f'ix_{table}_slug'), ['slug'], unique=True)
        for col in ['category', 'sector_id', 'status', 'classification', *extra_indexes]:
            b.create_index(b.f(f'ix_{table}_{col}'), [col], unique=False)


def upgrade() -> None:
    _create('spectrum_bands', [
        sa.Column('low_hz', sa.Float(), nullable=True),
        sa.Column('high_hz', sa.Float(), nullable=True),
        sa.Column('itu_designation', sa.String(length=8), nullable=True),
        sa.Column('allocation_authority', sa.String(length=80), nullable=True),
    ], ['itu_designation'])
    _create('best_practices', [
        sa.Column('number', sa.String(length=20), nullable=False),
        sa.Column('retired', sa.Boolean(), nullable=False),
        sa.Column('network_types', sa.JSON(), nullable=False),
        sa.Column('industry_roles', sa.JSON(), nullable=False),
        sa.Column('keywords', sa.JSON(), nullable=False),
    ], ['number', 'retired'])


def downgrade() -> None:
    op.drop_table('best_practices')
    op.drop_table('spectrum_bands')
