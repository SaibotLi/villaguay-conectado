import { Phone } from 'lucide-react'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import styles from './Services.module.css'

const emergencies = [
  ['Bomberos', '100'],
  ['Policía', '101'],
  ['Defensa Civil', '103'],
  ['Emergencias médicas · Hospital Santa Rosa', '107'],
]

const municipal = [
  ['Centro de Atención al Vecino', '423232'],
  ['Municipalidad · Central', '421331'],
  ['Oficina de Empleo', '424138'],
  ['Obras Públicas', '423843'],
  ['Corralón N.º 1', '421268'],
  ['Corralón N.º 2', '421831'],
  ['Obras Sanitarias', '421333'],
  ['Defensa del Consumidor', '424655'],
]

function UsefulContacts() {
  useDocumentTitle('Teléfonos útiles')
  const groups = [
    { name: 'Emergencias', contacts: emergencies, prefix: '' },
    { name: 'Municipalidad', contacts: municipal, prefix: '03455-' },
  ]

  return (
    <section className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <h1>Teléfonos útiles de Villaguay</h1>
          <p>Números de emergencia y dependencias municipales para llamar en un toque.</p>
        </div>
      </header>

      {groups.map(({ name, contacts, prefix }) => (
        <section className={styles.detail} key={name}>
          <h2>{name}</h2>
          <ul className={styles.contactList}>
            {contacts.map(([label, number]) => {
              const displayNumber = `${prefix}${number}`
              const telHref = `tel:${prefix.replace('-', '')}${number}`
              return (
                <li key={label} className={styles.contactRow}>
                  <div className={styles.contactInfo}>
                    <strong>{label}</strong>
                    <span className={styles.contactNumber}>{displayNumber}</span>
                  </div>
                  <a className={styles.callButton} href={telHref}>
                    <Phone size={15} aria-hidden="true" /> Llamar
                  </a>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </section>
  )
}

export default UsefulContacts
