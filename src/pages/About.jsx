export default function About() {
  return (
    <>
      <span className="badge bg-danger mb-3">NUESTRA TIENDA</span>
      <h1>Nosotros</h1>
      <p className="lead">
        SportX Chile es una propuesta de tienda online de equipamiento deportivo
        para boxeo, fitness y entrenamiento.
      </p>
      <section className="mt-4" aria-labelledby="video-titulo">
        <h2 id="video-titulo" className="h4">
          Conoce SportX en 12 segundos
        </h2>
        <div className="ratio ratio-16x9 rounded-4 overflow-hidden shadow-sm">
          <video
            controls
            muted
            playsInline
            preload="metadata"
            poster="video/sportx-presentacion.jpg"
            aria-describedby="video-descripcion"
          >
            <source src="video/sportx-presentacion.mp4" type="video/mp4" />
            Tu navegador no puede reproducir este video.
          </video>
        </div>
        <p id="video-descripcion" className="text-muted small mt-2">
          Video de presentación: categorías de la tienda, ofertas semanales y
          pago seguro con Webpay.
        </p>
      </section>
      <div className="row g-4 mt-2">
        <section className="col-md-6">
          <div className="card p-4 h-100">
            <h2 className="h4">Nuestra misión</h2>
            <p>
              Facilitar la elección de equipamiento mediante un catálogo claro,
              información de stock y una compra sencilla.
            </p>
          </div>
        </section>
        <section className="col-md-6">
          <div className="card p-4 h-100">
            <h2 className="h4">Nuestra visión</h2>
            <p>
              Desarrollar una experiencia digital accesible que acompañe a las
              personas en sus actividades deportivas.
            </p>
          </div>
        </section>
      </div>
      <p className="text-muted mt-4">
        Proyecto académico de Desarrollo Fullstack II. La tienda y las compras
        son de demostración.
      </p>
    </>
  );
}
