import { Link } from 'react-router-dom';
import SafeImage from './SafeImage';
import type { Person } from '../types';
import './PersonCard.css';

interface Props {
  person: Person;
}

export default function PersonCard({ person }: Props) {
  return (
    <Link to={`/person/${person.id}`} className="person-card">
      <div className="person-card-image">
        <SafeImage src={person.profile} alt={person.name} type="avatar" />
      </div>
      <div className="person-card-body">
        <h3 className="person-card-name">{person.name}</h3>
        <span className="person-card-department">{person.department}</span>
        {person.birthday && (
          <div className="person-card-meta">
            <span className="person-card-birthday">{person.birthday}</span>
            {person.age !== undefined && (
              <span className="person-card-age">({person.age})</span>
            )}
          </div>
        )}
        {person.knownFor.length > 0 && (
          <div className="person-card-known">
            {person.knownFor.slice(0, 2).map((k, i) => (
              <span key={k.id} className="person-card-known-item">
                {k.title}{i < Math.min(person.knownFor.length, 2) - 1 ? ',' : ''}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
