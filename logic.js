(function (root) {
  'use strict';

  function uniqueSorted(list) {
    return Array.from(new Set(list || [])).sort();
  }

  function compareSets(selectedList, expectedList) {
    const selected = uniqueSorted(selectedList);
    const expected = uniqueSorted(expectedList);
    const missed = expected.filter((x) => !selected.includes(x));
    const extra = selected.filter((x) => !expected.includes(x));
    return {
      ok: missed.length === 0 && extra.length === 0,
      selected,
      expected,
      missed,
      extra
    };
  }

  function evaluatePractice(exercise, answer) {
    const safe = answer || {};
    const pkCheck = compareSets(safe.pks || [], exercise.pks || []);
    const offenderCheck = compareSets(safe.offenders || [], exercise.offenders || []);
    const normCheck = {
      ok: safe.norm === exercise.norm,
      selected: safe.norm || null,
      expected: exercise.norm
    };
    const cardCheck = {
      ok: safe.cardinality === exercise.cardinality,
      selected: safe.cardinality || null,
      expected: exercise.cardinality
    };

    const checks = {
      pk: pkCheck.ok,
      norm: normCheck.ok,
      offenders: offenderCheck.ok,
      cardinality: cardCheck.ok
    };

    const score =
      (checks.pk ? 1 : 0) +
      (checks.norm ? 1 : 0) +
      (checks.offenders ? 1 : 0) +
      (checks.cardinality ? 1 : 0);

    return {
      score,
      maxScore: 4,
      checks,
      details: {
        pk: pkCheck,
        norm: normCheck,
        offenders: offenderCheck,
        cardinality: cardCheck
      }
    };
  }

  function evaluateAcid(scenario, chosenProp) {
    return {
      ok: chosenProp === scenario.answer,
      expected: scenario.answer,
      chosen: chosenProp || null
    };
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getTable(schema, name) {
    return schema.tables.find((t) => t.name === name);
  }

  function buildSql(schema, activeSet) {
    const lines = [
      '-- Sleep Study Relational Schema (MySQL 8 / InnoDB)',
      `-- Applied fixes: ${activeSet.size > 0 ? Array.from(activeSet).join(', ') : 'none (original diagram)'}`,
      ''
    ];

    const hasChecks = activeSet.has('acid_checks');
    const hasUnique = activeSet.has('unique_lookups');

    for (const table of schema.tables) {
      const pkCols = table.columns.filter((c) => c.pk).map((c) => c.name);
      const defs = [];

      for (const col of table.columns) {
        const parts = [`  ${col.name} ${col.type}`];
        if (col.notNull || col.pk) parts.push('NOT NULL');
        if (col.unique) parts.push('UNIQUE');
        defs.push(parts.join(' '));
      }

      if (pkCols.length > 0) {
        defs.push(`  PRIMARY KEY (${pkCols.join(', ')})`);
      }

      if (table.name === 'PERSON') {
        defs.push('  FOREIGN KEY (country_id) REFERENCES COUNTRY(country_id)');
        defs.push('  FOREIGN KEY (occupation_id) REFERENCES OCCUPATION(occupation_id)');
        if (hasUnique) {
          defs.push('  INDEX idx_person_country (country_id)');
          defs.push('  INDEX idx_person_occupation (occupation_id)');
        }
        if (hasChecks) {
          defs.push('  CHECK (age BETWEEN 0 AND 120)');
        }
      } else if (table.name === 'OBSERVATION') {
        defs.push(`  FOREIGN KEY (person_id) REFERENCES PERSON(person_id)${hasChecks ? ' ON DELETE CASCADE' : ''}`);
      } else if (
        table.name === 'SLEEP_METRICS' ||
        table.name === 'HEALTH_METRICS' ||
        table.name === 'LIFESTYLE_FACTORS'
      ) {
        defs.push(
          `  FOREIGN KEY (person_id, observation_no) REFERENCES OBSERVATION(person_id, observation_no)${hasChecks ? ' ON DELETE CASCADE' : ''}`
        );
        if (hasChecks && table.name === 'SLEEP_METRICS') {
          defs.push('  CHECK (sleep_duration_hrs BETWEEN 0 AND 24)');
          defs.push('  CHECK (rem_percentage + deep_sleep_percentage <= 100.0)');
        }
        if (hasChecks && table.name === 'LIFESTYLE_FACTORS') {
          defs.push('  CHECK (stress_score BETWEEN 0 AND 10)');
        }
      } else if (table.name === 'PERSON_CONDITION') {
        defs.push(`  FOREIGN KEY (person_id) REFERENCES PERSON(person_id)${hasChecks ? ' ON DELETE CASCADE' : ''}`);
        defs.push(`  FOREIGN KEY (condition_id) REFERENCES MENTAL_CONDITION(condition_id)${hasChecks ? ' ON DELETE RESTRICT' : ''}`);
      }

      lines.push(`CREATE TABLE ${table.name} (`);
      lines.push(defs.join(',\n'));
      lines.push(') ENGINE=InnoDB;');
      lines.push('');
    }

    if (activeSet.has('acid_sp_view')) {
      lines.push('-- ACID Atomicity: Stored Procedure with IN/OUT + Transaction');
      lines.push('DELIMITER $$');
      lines.push('CREATE PROCEDURE sp_record_observation(');
      lines.push('  IN p_person_id INT,');
      lines.push('  IN p_obs_no INT,');
      lines.push('  IN p_season VARCHAR(20),');
      lines.push('  IN p_day_type VARCHAR(10),');
      lines.push('  IN p_sleep_hrs DECIMAL(4,2),');
      lines.push('  IN p_quality DECIMAL(3,1),');
      lines.push('  IN p_stress DECIMAL(3,1),');
      lines.push('  OUT p_status VARCHAR(64)');
      lines.push(')');
      lines.push('BEGIN');
      lines.push('  DECLARE EXIT HANDLER FOR SQLEXCEPTION');
      lines.push('  BEGIN');
      lines.push('    ROLLBACK;');
      lines.push("    SET p_status = 'ROLLED_BACK';");
      lines.push('  END;');
      lines.push('');
      lines.push('  START TRANSACTION;');
      lines.push('    INSERT INTO OBSERVATION (person_id, observation_no, season, day_type)');
      lines.push('    VALUES (p_person_id, p_obs_no, p_season, p_day_type);');
      lines.push('');
      lines.push('    INSERT INTO SLEEP_METRICS (person_id, observation_no, sleep_duration_hrs, sleep_quality_score)');
      lines.push('    VALUES (p_person_id, p_obs_no, p_sleep_hrs, p_quality);');
      lines.push('');
      lines.push('    INSERT INTO LIFESTYLE_FACTORS (person_id, observation_no, stress_score)');
      lines.push('    VALUES (p_person_id, p_obs_no, p_stress);');
      lines.push('  COMMIT;');
      lines.push("  SET p_status = 'COMMITTED';");
      lines.push('END$$');
      lines.push('DELIMITER ;');
      lines.push('');
      lines.push('-- Reporting View (JOIN + GROUP BY + Aggregates)');
      lines.push('CREATE VIEW v_person_sleep_summary AS');
      lines.push('SELECT');
      lines.push('  p.person_id,');
      lines.push('  c.country_name,');
      lines.push('  o.occupation_name,');
      lines.push('  COUNT(ob.observation_no) AS total_obs,');
      lines.push('  ROUND(AVG(sm.sleep_duration_hrs), 2) AS avg_sleep_hrs,');
      lines.push('  ROUND(AVG(lf.stress_score), 1) AS avg_stress');
      lines.push('FROM PERSON p');
      lines.push('JOIN COUNTRY c ON c.country_id = p.country_id');
      lines.push('JOIN OCCUPATION o ON o.occupation_id = p.occupation_id');
      lines.push('JOIN OBSERVATION ob ON ob.person_id = p.person_id');
      lines.push('JOIN SLEEP_METRICS sm ON sm.person_id = ob.person_id AND sm.observation_no = ob.observation_no');
      lines.push('JOIN LIFESTYLE_FACTORS lf ON lf.person_id = ob.person_id AND lf.observation_no = ob.observation_no');
      lines.push('GROUP BY p.person_id, c.country_name, o.occupation_name;');
    }

    return lines.join('\n');
  }

  function applySchemaFixes(baseSchema, activeFixIds) {
    const schema = clone(baseSchema);
    const activeSet = new Set(activeFixIds || []);
    const warnings = [];

    if (activeSet.has('unique_lookups')) {
      const country = getTable(schema, 'COUNTRY');
      const occ = getTable(schema, 'OCCUPATION');
      const cn = country && country.columns.find((c) => c.name === 'country_name');
      const on = occ && occ.columns.find((c) => c.name === 'occupation_name');
      if (cn) {
        cn.unique = true;
        cn.notNull = true;
      }
      if (on) {
        on.unique = true;
        on.notNull = true;
      }
    } else {
      warnings.push({
        id: 'unique_lookups',
        table: 'COUNTRY / OCCUPATION',
        tr: 'country_name ve occupation_name üzerinde UNIQUE kısıtı yok (mükerrer kayıt riski).',
        en: 'No UNIQUE constraint on country_name or occupation_name (duplicate risk).'
      });
    }

    if (activeSet.has('fix_2nf_person_attrs')) {
      const person = getTable(schema, 'PERSON');
      const sleep = getTable(schema, 'SLEEP_METRICS');
      const life = getTable(schema, 'LIFESTYLE_FACTORS');

      if (sleep) {
        const idx = sleep.columns.findIndex((c) => c.name === 'weekend_sleep_diff_hrs');
        if (idx >= 0) {
          const [col] = sleep.columns.splice(idx, 1);
          col.moved = true;
          person.columns.push(col);
        }
      }
      if (life) {
        const idx = life.columns.findIndex((c) => c.name === 'shift_work');
        if (idx >= 0) {
          const [col] = life.columns.splice(idx, 1);
          col.moved = true;
          person.columns.push(col);
        }
      }
    } else {
      warnings.push({
        id: 'fix_2nf_person_attrs',
        table: 'SLEEP_METRICS / LIFESTYLE_FACTORS',
        tr: 'shift_work ve weekend_sleep_diff_hrs kişi bazlıdır, gözlem tablosunda 2NF kısmi bağımlılık yaratır.',
        en: 'shift_work and weekend_sleep_diff_hrs belong on PERSON; keeping them in observation tables creates 2NF partial dependencies.'
      });
    }

    if (activeSet.has('fix_1nf_conditions')) {
      const health = getTable(schema, 'HEALTH_METRICS');
      if (health) {
        const idx = health.columns.findIndex((c) => c.name === 'mental_health_condition');
        if (idx >= 0) health.columns.splice(idx, 1);
      }

      schema.tables.push(
        {
          name: 'PERSON_CONDITION',
          x: 680,
          y: 195,
          w: 235,
          added: true,
          role: { tr: 'M:N ara tablo (1NF/3NF)', en: 'M:N junction table (1NF/3NF)' },
          columns: [
            { name: 'person_id', type: 'INT', pk: true, fk: 'PERSON.person_id', notNull: true },
            { name: 'condition_id', type: 'INT', pk: true, fk: 'MENTAL_CONDITION.condition_id', notNull: true }
          ]
        },
        {
          name: 'MENTAL_CONDITION',
          x: 30,
          y: 195,
          w: 225,
          added: true,
          role: { tr: 'Durum referans tablosu', en: 'Condition lookup table' },
          columns: [
            { name: 'condition_id', type: 'INT', pk: true, notNull: true },
            { name: 'condition_name', type: 'VARCHAR(50)', unique: true, notNull: true }
          ]
        }
      );

      schema.relations.push(
        { from: 'PERSON', to: 'PERSON_CONDITION', identifying: true, card: '1:N' },
        { from: 'MENTAL_CONDITION', to: 'PERSON_CONDITION', identifying: true, card: '1:N' }
      );
    } else {
      warnings.push({
        id: 'fix_1nf_conditions',
        table: 'HEALTH_METRICS',
        tr: 'mental_health_condition metin olarak tutuluyor; çoklu durum girilirse 1NF bozulur.',
        en: 'mental_health_condition is stored as text; multiple values would break 1NF.'
      });
    }

    if (!activeSet.has('acid_checks')) {
      warnings.push({
        id: 'acid_checks',
        table: 'PERSON / SLEEP / LIFESTYLE',
        tr: 'CHECK kısıtları ve ON DELETE CASCADE eksik (ACID Consistency riski).',
        en: 'Missing CHECK constraints and ON DELETE CASCADE (ACID Consistency risk).'
      });
    }

    if (!activeSet.has('acid_sp_view')) {
      warnings.push({
        id: 'acid_sp_view',
        table: 'SQL / Phase II',
        tr: 'Transaction içeren Stored Procedure ve Reporting View henüz üretilmedi.',
        en: 'Transaction Stored Procedure and Reporting View not generated yet.'
      });
    }

    return {
      tables: schema.tables,
      relations: schema.relations,
      warnings,
      appliedCount: activeSet.size,
      totalFixes: 5,
      sql: buildSql(schema, activeSet)
    };
  }

  const DB_LOGIC = {
    evaluatePractice,
    evaluateAcid,
    applySchemaFixes
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DB_LOGIC;
  } else {
    root.DB_LOGIC = DB_LOGIC;
  }
})(typeof window !== 'undefined' ? window : globalThis);
