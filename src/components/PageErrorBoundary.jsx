import { Component } from 'react';
import { Link } from 'react-router-dom';

export default class PageErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Error al mostrar la página:', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-6 shadow-sm">
        <h1 className="text-lg font-bold text-rose-800">No se pudo mostrar esta pantalla</h1>
        <p className="mt-2 text-sm text-slate-600">
          Ocurrió un error inesperado. Regresa a Mis mascotas e inténtalo de nuevo.
        </p>
        {import.meta.env.DEV && (
          <pre className="mt-3 overflow-auto rounded-lg bg-rose-50 p-3 text-xs text-rose-800">
            {this.state.error.message}
          </pre>
        )}
        <Link to="/mascotas" className="mt-4 inline-flex rounded-xl bg-marino px-4 py-2 text-sm font-semibold text-white">
          Volver a Mis mascotas
        </Link>
      </section>
    );
  }
}
