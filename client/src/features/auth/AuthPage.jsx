import React from 'react';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';

export default function AuthPage() {
  return (
    <section>
      <h2>Authentication</h2>
      <LoginForm />
      <RegisterForm />
    </section>
  );
}

