const bcrypt = require('bcrypt');

const password = 'Lofy@123';  // ← change this

bcrypt.hash(password, 10)
  .then(hash => {
    console.log('Your hashed password:');
    console.log(hash);
  })
  .catch(err => console.error('Error:', err));
