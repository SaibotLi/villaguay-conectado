import { Phone } from 'lucide-react'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import styles from './Services.module.css'

const emergencies = [
  ['Bomberos', '100'],
  ['Policía', '101'],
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
    { name: 'Emergencias', contacts: emergencies, prefix: '', source: 'https://www.villaguay.gob.ar/contacto/' },
    { name: 'Municipalidad', contacts: municipal, prefix: '03455-', source: 'https://www.villaguay.gob.ar/app/telefonos-municipales' },
  ]

  return (
    <section className={styles.page}>
      <h1>Teléfonos útiles de Villaguay</h1>
      {groups.map(({ name, contacts, prefix, source }) => (
        <section className={styles.detail} key={name}>
          <h2>{name}</h2>
          <ul className={styles.hours}>
            {contacts.map(([label, number]) => (
              <li key={label}>
                <a className={styles.back} href={`tel:${prefix.replace('-', '')}${number}`}>
                  <Phone size={16} aria-hidden="true" /> {label} · {prefix}{number}
                </a>
              </li>
            ))}
          </ul>
          <a href={source} target="_blank" rel="noreferrer">Fuente municipal</a>
        </section>
      ))}
    </section>
  )
}

export default UsefulContacts
