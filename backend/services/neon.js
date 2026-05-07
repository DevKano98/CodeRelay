const { Pool } = require('pg');

class NeonService {
  constructor() {
    this.pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
      max: parseInt(process.env.DB_POOL_MAX || '20', 10),
      idleTimeoutMillis: 30000
    });
  }

  async createTeam(data) {
    const result = await this.pool.query(
      `insert into teams (team_name, members, password, college, status)
       values ($1, $2::jsonb, $3, $4, $5) returning *`,
      [data.team_name, JSON.stringify(data.members || []), data.password, data.college, data.status || 'pending']
    );
    return result.rows[0];
  }

  async getTeamById(id) {
    const result = await this.pool.query('select * from teams where id = $1 limit 1', [id]);
    return result.rows[0] || null;
  }

  async getTeamByName(teamName) {
    const result = await this.pool.query('select * from teams where team_name = $1 limit 1', [teamName]);
    return result.rows[0] || null;
  }

  async updateTeamStatus(id, status) {
    const result = await this.pool.query(
      'update teams set status = $1 where id = $2 returning *',
      [status, id]
    );
    return result.rows[0] || null;
  }

  async createContest(data) {
    const result = await this.pool.query(
      `insert into contests (name, slug, competition_type, scoring_mode, config, status, starts_at, ends_at)
       values ($1, $2, $3, $4, $5::jsonb, $6, $7, $8) returning *`,
      [
        data.name,
        data.slug,
        data.competition_type || 'coding',
        data.scoring_mode || 'icpc',
        JSON.stringify(data.config || {}),
        data.status || 'draft',
        data.starts_at || null,
        data.ends_at || null
      ]
    );
    return result.rows[0];
  }

  async getContests() {
    const result = await this.pool.query('select * from contests order by created_at desc');
    return result.rows;
  }

  async getContestById(id) {
    const result = await this.pool.query('select * from contests where id = $1 limit 1', [id]);
    return result.rows[0] || null;
  }

  async getActiveContest() {
    const result = await this.pool.query(
      "select * from contests where status = 'active' order by created_at desc limit 1"
    );
    return result.rows[0] || null;
  }

  async activateContest(contestId) {
    await this.pool.query("update contests set status = 'draft' where status = 'active'");
    const result = await this.pool.query(
      "update contests set status = 'active' where id = $1 returning *",
      [contestId]
    );
    return result.rows[0] || null;
  }

  async getProblems(level = null, contestId = null) {
    if (level && contestId) {
      const result = await this.pool.query(
        'select * from problems where level = $1 and contest_id = $2 order by level asc',
        [level, contestId]
      );
      return result.rows;
    }
    if (contestId) {
      const result = await this.pool.query('select * from problems where contest_id = $1 order by level asc', [contestId]);
      return result.rows;
    }
    const result = level
      ? await this.pool.query('select * from problems where level = $1 order by level asc', [level])
      : await this.pool.query('select * from problems order by level asc');
    return result.rows;
  }

  async getProblemById(id) {
    const result = await this.pool.query('select * from problems where id = $1 limit 1', [id]);
    return result.rows[0] || null;
  }

  async createProblem(data) {
    const result = await this.pool.query(
      `insert into problems (contest_id, title, description, task_type, level, language, mcq_options, expected_text_answer, test_cases, time_limit)
       values ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8, $9::jsonb, $10) returning *`,
      [
        data.contest_id || null,
        data.title,
        data.description,
        data.task_type || 'coding',
        data.level,
        JSON.stringify(data.language || []),
        JSON.stringify(data.mcq_options || []),
        data.expected_text_answer || null,
        JSON.stringify(data.test_cases || []),
        data.time_limit || 2000
      ]
    );
    return result.rows[0];
  }

  async deleteProblem(id) {
    await this.pool.query('delete from problems where id = $1', [id]);
    return true;
  }

  async getContestProgress(teamId, contestId) {
    const result = await this.pool.query(
      'select * from contest_progress where team_id = $1 and contest_id = $2 limit 1',
      [teamId, contestId]
    );
    return result.rows[0] || null;
  }

  async createContestProgress(teamId, contestId) {
    const result = await this.pool.query(
      'insert into contest_progress (team_id, contest_id) values ($1, $2) returning *',
      [teamId, contestId]
    );
    return result.rows[0];
  }

  async updateContestProgress(id, data) {
    const fields = [];
    const values = [];
    let i = 1;
    Object.entries(data).forEach(([key, value]) => {
      if (key === 'completed_levels') {
        fields.push(`${key} = $${i}::jsonb`);
        values.push(JSON.stringify(value || []));
      } else {
        fields.push(`${key} = $${i}`);
        values.push(value);
      }
      i += 1;
    });
    values.push(id);
    const result = await this.pool.query(
      `update contest_progress set ${fields.join(', ')} where id = $${i} returning *`,
      values
    );
    return result.rows[0] || null;
  }

  async createSubmission(data) {
    const result = await this.pool.query(
      `insert into submissions (contest_id, team_id, problem_id, code, language, answer_text, answer_choice, status, score, time_taken, submitted_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) returning *`,
      [
        data.contest_id || null,
        data.team_id,
        data.problem_id,
        data.code || '',
        data.language || '',
        data.answer_text || null,
        data.answer_choice || null,
        data.status,
        data.score || 0,
        data.time_taken || 0,
        data.submitted_at || new Date().toISOString()
      ]
    );
    return result.rows[0];
  }

  async getSubmissionsByTeam(teamId, contestId = null) {
    const query = `
      select s.*, p.id as problem_id_join, p.title as problem_title, p.level as problem_level
      from submissions s
      left join problems p on p.id = s.problem_id
      where s.team_id = $1 ${contestId ? 'and s.contest_id = $2' : ''}
      order by s.submitted_at desc
    `;
    const result = await this.pool.query(query, contestId ? [teamId, contestId] : [teamId]);
    return result.rows.map((row) => ({
      ...row,
      problem: row.problem_id_join ? { id: row.problem_id_join, title: row.problem_title, level: row.problem_level } : null
    }));
  }

  async getLeaderboard(contestId) {
    const result = await this.pool.query(
      `select t.team_name, cp.total_score, cp.completed_levels, cp.total_duration_ms
       from contest_progress cp
       join teams t on t.id = cp.team_id
       where t.status = 'approved' and cp.contest_id = $1
       order by cp.total_score desc, cp.total_duration_ms asc limit 100`,
      [contestId]
    );
    return result.rows.map((row) => ({
      teams: { team_name: row.team_name },
      total_score: row.total_score,
      completed_levels: row.completed_levels,
      total_duration_ms: row.total_duration_ms
    }));
  }

  async getPendingTeams() {
    const result = await this.pool.query("select * from teams where status = 'pending' order by created_at desc");
    return result.rows;
  }

  async getStats() {
    const [teams, submissions] = await Promise.all([
      this.pool.query('select count(*)::int as total from teams'),
      this.pool.query('select count(*)::int as total from submissions')
    ]);
    return {
      totalTeams: teams.rows[0]?.total || 0,
      totalSubmissions: submissions.rows[0]?.total || 0
    };
  }
}

module.exports = new NeonService();
