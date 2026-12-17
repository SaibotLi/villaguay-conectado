import { Link } from 'react-router-dom'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import styles from './Terms.module.css'

const FAQS = [
  {
    q: '¿Tiene costo aparecer en el directorio de VillaguayConectado?',
    a: 'No. La ficha básica en Servicios es gratuita y no requiere crear una cuenta. Si un comercio quiere gestionar su ficha directamente o proponer eventos vinculados, puede crear una cuenta y solicitar la vinculación.',
  },
  {
    q: '¿Cómo sumo o actualizo los datos de mi negocio?',
    a: 'Podés enviarnos los datos desde la opción “Registrar mi negocio” (WhatsApp o correo) o, si tu ficha ya figura en Servicios, iniciar sesión y tocar “Reclamar esta ficha”.',
  },
  {
    q: '¿Por qué algunos comercios no muestran teléfono o WhatsApp?',
    a: 'Por respeto a la privacidad y exactitud de los datos, solo publicamos teléfonos, WhatsApp y redes cuando el comercio confirmó expresamente su publicación.',
  },
  {
    q: '¿Cómo se aprueban los eventos de la agenda?',
    a: 'Cualquier usuario registrado puede proponer un evento. Antes de aparecer en /eventos, un administrador revisa la propuesta para verificar fecha, lugar y contenido.',
  },
  {
    q: '¿Cómo pido corregir o retirar una ficha?',
    a: 'Podés escribirnos por WhatsApp o correo desde Contacto, o usar el botón de reporte dentro de la ficha cuando esté habilitado.',
  },
]

function Terms() {
  useDocumentTitle('Términos y Preguntas Frecuentes')

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <p className={styles.eyebrow}>Información legal y ayuda</p>
        <h1>Términos, Condiciones y Preguntas Frecuentes</h1>
        <p className={styles.lead}>
          Reglas claras sobre cómo funciona VillaguayConectado, el uso de datos de comercios y la
          difusión de eventos locales.
        </p>
      </header>

      <section className={styles.card} aria-labelledby="terms-heading">
        <h2 id="terms-heading">Términos y Condiciones de Uso</h2>

        <h3>1. Rol de la plataforma</h3>
        <p>
          VillaguayConectado es una guía comunitaria y agenda local de la ciudad de Villaguay,
          Entre Ríos. Su función es centralizar y difundir información pública de eventos, comercios
          y teléfonos útiles. No intermedia en contrataciones, compras, reservas ni acuerdos entre
          vecinos y comercios u organizadores.
        </p>

        <h3>2. Autorización sobre datos e imágenes</h3>
        <p>
          Los datos comerciales (teléfonos, WhatsApp, redes, horarios y descripciones) se publican
          únicamente cuando cuentan con autorización o confirmación del responsable. Las imágenes y
          flyers subidos para eventos deben contar con permiso de uso de sus organizadores.
        </p>

        <h3>3. Exactitud, moderación y retiro</h3>
        <p>
          Los organizadores y titulares son responsables por la veracidad y vigencia de la
          información que envían. El equipo administrador puede moderar, corregir o retirar fichas y
          eventos que contengan datos erróneos, duplicados o contrarios a la convivencia local.
          Cualquier titular puede solicitar la corrección o baja de sus datos en cualquier momento.
        </p>

        <h3>4. Menciones promocionales</h3>
        <p>
          En caso de habilitarse espacios destacados o eventos promocionados, se identificarán de
          forma visible con su condición y vigencia.
        </p>

        <h3>5. Responsable y canal de contacto</h3>
        <p>
          Responsable del proyecto: <strong>Tobías Linares</strong>. Para consultas,
          actualizaciones o ejercicio de derechos sobre datos personales, escribí a{' '}
          <a href="mailto:TobiL8485@gmail.com">TobiL8485@gmail.com</a> o visitá la sección{' '}
          <Link to="/contacto">Contacto</Link>.
        </p>
      </section>

      <section className={styles.card} aria-labelledby="faq-heading">
        <h2 id="faq-heading">Preguntas Frecuentes (F.A.Q.)</h2>
        <dl className={styles.faqList}>
          {FAQS.map((item) => (
            <div key={item.q} className={styles.faqItem}>
              <dt>{item.q}</dt>
              <dd>{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}

export default Terms
