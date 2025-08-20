require('dotenv').config();
const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const app = express();
const port = process.env.PORT || 3000;

// Middleware to parse JSON bodies
app.use(express.json());

// Initialize Supabase client
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

// API Endpoints
app.get('/', async (req, res) => {
  try {
    const data = {
      message: "Welcome to the Evotar API",
      status: "Running",
      serverTime: new Date().toISOString(),
      apiVersion: "1.0.0"
    };
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /elections - Fetch public elections
app.get('/elections', async (req, res) => {
  try {
    const { data, error } = await supabase.rpc('get_public_elections');
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /elections/{id}/candidates - Fetch candidates for a specific election
app.get('/elections/:id/candidates', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('election_candidates_view') // Replace with your view name
      .select('*')
      .eq('election_id', req.params.id);
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /elections/{id}/vote - Cast an anonymous vote
app.post('/elections/:id/vote', async (req, res) => {
  try {
    const { session_id, error: sessionError } = await supabase.rpc('create_voting_session', {
      election_id: req.params.id
    });
    if (sessionError) throw sessionError;

    const { data, error: voteError } = await supabase.rpc('cast_anonymous_vote', {
      session_id: session_id,
      vote_data: req.body
    });
    if (voteError) throw voteError;

    res.status(201).json({ message: "Vote cast successfully", data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /elections/{id}/results - Fetch election results
app.get('/elections/:id/results', async (req, res) => {
  try {
    const { data, error } = await supabase.rpc('get_election_results', {
      election_id: req.params.id
    });
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /auth/verify - Verify two-factor code
app.post('/auth/verify', async (req, res) => {
  try {
    const { data, error } = await supabase.rpc('verify_two_factor_code', {
      code: req.body.code,
      user_id: req.body.user_id // Adjust based on your auth setup
    });
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /receipts/verify - Verify vote receipt
app.post('/receipts/verify', async (req, res) => {
  try {
    const { data, error } = await supabase.rpc('verify_vote_receipt', {
      receipt_id: req.body.receipt_id
    });
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/* New Endpoint to Access _vote_receipts_storage View */
app.get('/receipts', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('_vote_receipts_storage')
      .select('*');
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start the server
app.listen(port, () => {
  console.log(`API server running on port ${port}`);
});