
const express = require('express');
const path = require('path');
const mysql2 = require('mysql2');
const bodyParser = require('body-parser');
const session = require('express-session');
const app = express();
//const multer = require('multer');

const db = mysql2.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'sportsbuddy'
});

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(session({ secret: 'clinic_secret', resave: false, saveUninitialized: true }));
app.use(express.static('public'));


app.get('/', (req, res) => {
  res.render('home');
});

app.get('/adminlogin', (req, res) => {
  res.render('adminlogin');
});

app.get('/events', async (req, res) => {
  try {
    const [sports] = await db.promise().query("SELECT * FROM sports");
    res.render('events', { sports });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error fetching sports data");
  }
});


app.post('/alogin', async (req, res) => {
  const { username, password } = req.body;
  try {
    const [admin] = await db.promise().query(
      'SELECT * FROM admin WHERE username = ? AND password = ?',
      [username, password]
    );
    if (admin.length > 0) {
      req.session.user = { username };
      const [sports] = await db.promise().query("SELECT * FROM sports");
      //req.session.user = { id: user.id, username: user.username };
      return res.render('admin', { sports: sports, username: req.session.user.username });
    } else {
      res.send('Invalid login credentials');
    }
  } catch (err) {
    console.error('Login DB Error:', err.message);
    res.status(500).send('Database error');
  }
});


app.get('/auth', (req, res) => {
  const formType = req.query.form || 'login';
  res.render('userlogin', { formType });
});

app.post('/ulogin', async (req, res) => {
  const { username, password } = req.body;
  try {
    const [user] = await db.promise().query(
      'SELECT * FROM user WHERE username = ? AND password = ?',
      [username, password]
    );
    if (user.length > 0) {
      req.session.user = { username };
      const [sports] = await db.promise().query("SELECT * FROM sports");
      return res.render('user', { sports: sports, username: req.session.user.username });
    } else {
      res.send('Invalid login credentials');
    }
  } catch (err) {
    console.error('Login DB Error:', err.message);
    res.status(500).send('Database error');
  }
});


app.post('/uregister', (req, res) => {
  const { username, password, phone } = req.body;

  // check if phone already exists
  db.query("SELECT * FROM user WHERE phone = ?", [phone], (err, results) => {
    if (err) return res.status(500).send("DB error");

    if (results.length > 0) {
      return res.render("userlogin", { formType: "register", errorMessage: "Phone number already registered!" });
    }

    // insert new user
    db.query("INSERT INTO user (username, password, phone) VALUES (?, ?, ?)",
      [username, password, phone],
      (err2) => {
        if (err2) return res.status(500).send("DB error");
        //res.send("Registration successful! <a href='/auth?form=login'>Login now</a>");
        res.redirect("/auth?form=login");
      }
    );
  });
});

app.get('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) return res.send('Error logging out');
    res.redirect('/');
  });
});

app.get('/admin', async (req, res) => {
  if (req.session.username === 'Adminlogin') {
    const [sports] = await db.promise().query('SELECT * FROM sports');
    res.render('admin', { sports, username: req.session.username });
  } else {
    res.redirect('/');
  }
});


app.post('/addsport', async (req, res) => {
  try {
    const { event, category, city, area, info } = req.body;

    // Insert sport
    await db.promise().query(
      'INSERT INTO sports (event, category, city, area, info) VALUES (?, ?, ?, ?, ?)',
      [event, category, city, area, info]
    );
    return res.render('thankyou');
  } catch (error) {
    console.error('Error adding sport:', error);
    res.status(500).send('Internal Server Error');
  }
});

app.post('/sports/delete/:id', async (req, res) => {
  const { id } = req.params;
  const username = req.session.username;

  try {
    await db.promise().query(
      "DELETE FROM sports WHERE id = ?", [id]
    );

    const [sports] = await db.promise().query('SELECT * FROM sports');

    return res.render('admin', { sports: sports, username: username });
  } catch (err) {
    console.error(err);
    return res.status(500).send("Server Error");
  }
});

app.post('/sports/userdelete/:id', async (req, res) => {
  const { id } = req.params;
  const username = req.session.username;

  try {
    await db.promise().query(
      "DELETE FROM sports WHERE id = ?", [id]
    );

    const [sports] = await db.promise().query('SELECT * FROM sports');

    return res.render('user', { sports: sports, username: username });
  } catch (err) {
    console.error(err);
    return res.status(500).send("Server Error");
  }
});

app.post('/sports/update/:id', async (req, res) => {
  const { id } = req.params;
  const { event, category, city, area, info } = req.body;
  const username = req.session.username;

  try {
    await db.promise().query(
      "UPDATE sports SET event=?, category=?, city=?, area=?, info=? WHERE id=?",
      [event, category, city, area, info, id]
    );

    const [sports] = await db.promise().query('SELECT * FROM sports');

    // Render the page with updated data
    return res.render('admin', { sports: sports, username: username });
  } catch (err) {
    console.error(err);
    return res.status(500).send("Server Error");
  }
});

app.post('/sports/userupdate/:id', async (req, res) => {
  const { id } = req.params;
  const { event, category, city, area, info } = req.body;
  const username = req.session.username;

  try {
    await db.promise().query(
      "UPDATE sports SET event=?, category=?, city=?, area=?, info=? WHERE id=?",
      [event, category, city, area, info, id]
    );

    const [sports] = await db.promise().query('SELECT * FROM sports');

    // Render the page with updated data
    return res.render('user', { sports: sports, username: username });
  } catch (err) {
    console.error(err);
    return res.status(500).send("Server Error");
  }
});


app.listen(4000, () => console.log('Server running on http://localhost:4000'));