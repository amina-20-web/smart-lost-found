/**
 * CreateItemPage.jsx — Smart Lost & Found
 * Formulaire de déclaration d'un objet perdu (LOST) ou trouvé (FOUND).
 * À la soumission, l'objet est enregistré dans MySQL via Item Service (port 8000)
 * et un événement ItemCreated est publié sur CloudAMQP !
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  ArrowLeft, CheckCircle2, AlertCircle,
  Send, Image as ImageIcon, X, Upload
} from 'lucide-react';

import { createItem, uploadItemImage, resolveItemImageUrl } from '../services/itemService';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 Mo

const CATEGORIES = [
  { value: 'BAG', label: '🎒 Sac & Bagagerie' },
  { value: 'ELECTRONICS', label: '💻 Électronique (Téléphone, PC, Écouteurs)' },
  { value: 'KEYS', label: '🔑 Clés' },
  { value: 'CLOTHING', label: '👕 Vêtement & Accessoire' },
  { value: 'DOCUMENTS', label: '📄 Documents & Cartes' },
  { value: 'JEWELRY', label: '💍 Bijoux & Montres' },
  { value: 'OTHER', label: '📦 Autre objet' },
];

const COMMON_COLORS = [
  'NOIR', 'BLANC', 'BLEU', 'ROUGE', 'GRIS',
  'VERT', 'JAUNE', 'MARRON', 'ARGENTÉ', 'DORÉ'
];

const CreateItemPage = ({ userId }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialType = searchParams.get('type') === 'FOUND' ? 'FOUND' : 'LOST';

  const [formData, setFormData] = useState({
    user_id: userId || 1,
    type: initialType,
    title: '',
    category: 'BAG',
    color: 'NOIR',
    location: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
  });

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState('');
  const [successItem, setSuccessItem] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setFormData((prev) => ({ ...prev, user_id: userId || 1 }));
  }, [userId]);

  useEffect(() => {
    const paramType = searchParams.get('type');
    if (paramType === 'LOST' || paramType === 'FOUND') {
      setFormData((prev) => ({ ...prev, type: paramType }));
    }
  }, [searchParams]);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase())) {
      setError('Format non supporté. Choisissez une image JPG, PNG, WEBP ou GIF.');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError('La photo est trop volumineuse (maximum 5 Mo).');
      e.target.value = '';
      return;
    }

    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setError(null);
    setSelectedImage(file);
    setImagePreviewUrl(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setSelectedImage(null);
    setImagePreviewUrl(null);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      let uploadedImageUrl = null;
      if (selectedImage) {
        setSubmitStatus('Téléversement de la photo...');
        uploadedImageUrl = await uploadItemImage(selectedImage);
      }

      setSubmitStatus("Publication de l'annonce...");
      const payload = {
        ...formData,
        user_id: Number(userId || formData.user_id),
        ...(uploadedImageUrl ? { image_url: uploadedImageUrl } : {}),
      };

      const created = await createItem(payload);
      setSuccessItem(created);
      handleRemoveImage();
    } catch (err) {
      const pydanticError = err.response?.data?.detail;
      if (Array.isArray(pydanticError) && pydanticError.length > 0) {
        const firstErr = pydanticError[0];
        const fieldName = firstErr.loc?.slice(-1)[0] || 'Champ';
        const labels = {
          title: 'Titre',
          category: 'Catégorie',
          color: 'Couleur',
          location: 'Lieu',
          description: 'Description',
          date: 'Date',
          type: 'Type',
        };
        const friendlyField = labels[fieldName] || fieldName;
        setError(`Le champ « ${friendlyField} » doit contenir au moins 2 caractères (${firstErr.msg}).`);
      } else if (typeof pydanticError === 'string') {
        setError(pydanticError);
      } else {
        setError(err.message || 'Erreur lors de la déclaration de l’objet.');
      }
    } finally {
      setSubmitting(false);
      setSubmitStatus('');
    }
  };

  return (
    <div style={{ maxWidth: '780px', margin: '0 auto', padding: '2.5rem 1.5rem 5rem' }}>
      
      {/* ── Bouton Retour ── */}
      <Link
        to="/"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          color: '#64748B',
          textDecoration: 'none',
          fontSize: '0.88rem',
          fontWeight: 600,
          marginBottom: '1.5rem',
        }}
      >
        <ArrowLeft size={16} /> Retour au fil d&apos;annonces
      </Link>

      {/* ── Succès : Affichage de la confirmation ── */}
      {successItem ? (
        <div style={{ background: '#FFFFFF', border: '1px solid #BBF7D0', borderRadius: '20px', padding: '2.25rem', textAlign: 'center', boxShadow: '0 4px 20px rgba(0,0,0,0.04)' }}>
          <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: '#DCFCE7', color: '#15803D', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
            <CheckCircle2 size={32} />
          </div>

          <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0F172A', marginBottom: '0.5rem' }}>
            Annonce publiée avec succès !
          </h2>
          
          <p style={{ color: '#475569', fontSize: '0.95rem', maxWidth: '480px', margin: '0 auto 1.5rem' }}>
            Votre annonce <strong>« {successItem.title} »</strong> (#{successItem.id}) est maintenant visible dans le fil et notre moteur recherche automatiquement d&apos;éventuelles correspondances.
          </p>

          {resolveItemImageUrl(successItem.image_url) && (
            <div style={{ maxWidth: '320px', margin: '0 auto 1.5rem', borderRadius: '14px', overflow: 'hidden', border: '1px solid #E2E8F0' }}>
              <img src={resolveItemImageUrl(successItem.image_url)} alt={successItem.title} style={{ width: '100%', maxHeight: '220px', objectFit: 'cover', display: 'block' }} />
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
            <button
              onClick={() => {
                setSuccessItem(null);
                handleRemoveImage();
                setFormData({
                  user_id: userId || 1,
                  type: 'LOST',
                  title: '',
                  category: 'BAG',
                  color: 'NOIR',
                  location: '',
                  description: '',
                  date: new Date().toISOString().split('T')[0],
                });
              }}
              style={{
                padding: '0.7rem 1.3rem',
                borderRadius: '10px',
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
                color: '#334155',
                fontWeight: 700,
                fontSize: '0.88rem',
                cursor: 'pointer',
              }}
            >
              Publier une autre annonce
            </button>

            <Link
              to={`/items/${successItem.id}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.7rem 1.3rem',
                borderRadius: '10px',
                border: '1px solid #C7D2FE',
                background: '#EEF2FF',
                color: '#4338CA',
                fontWeight: 700,
                textDecoration: 'none',
                fontSize: '0.88rem',
              }}
            >
              Voir l&apos;annonce
            </Link>

            <Link
              to="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.7rem 1.4rem',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
                color: '#FFFFFF',
                fontWeight: 700,
                textDecoration: 'none',
                fontSize: '0.88rem',
              }}
            >
              Retour au fil d&apos;annonces →
            </Link>
          </div>
        </div>
      ) : (
        /* ── Formulaire de déclaration ── */
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '20px', padding: '2.25rem', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
          
          <div style={{ marginBottom: '1.75rem' }}>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0F172A', letterSpacing: '-0.02em' }}>
              Déclarer un Objet
            </h1>
            <p style={{ color: '#64748B', fontSize: '0.9rem', marginTop: '0.35rem' }}>
              Remplissez les détails ci-dessous pour lancer la détection automatique de correspondances.
            </p>
          </div>

          {error && (
            <div style={{ background: '#FFF1F2', border: '1px solid #FECDD3', borderRadius: '12px', padding: '0.85rem 1rem', color: '#9F1239', fontSize: '0.88rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>

            {/* Type : LOST ou FOUND */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.5rem' }}>
                Que souhaitez-vous déclarer ?
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, type: 'LOST' }))}
                  style={{
                    padding: '0.9rem',
                    borderRadius: '12px',
                    border: formData.type === 'LOST' ? '2px solid #E11D48' : '1px solid #CBD5E1',
                    background: formData.type === 'LOST' ? '#FFF1F2' : '#FFFFFF',
                    color: formData.type === 'LOST' ? '#BE123C' : '#64748B',
                    fontWeight: 800,
                    fontSize: '0.92rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                  }}
                >
                  🔴 J'ai perdu un objet (LOST)
                </button>

                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, type: 'FOUND' }))}
                  style={{
                    padding: '0.9rem',
                    borderRadius: '12px',
                    border: formData.type === 'FOUND' ? '2px solid #059669' : '1px solid #CBD5E1',
                    background: formData.type === 'FOUND' ? '#ECFDF5' : '#FFFFFF',
                    color: formData.type === 'FOUND' ? '#047857' : '#64748B',
                    fontWeight: 800,
                    fontSize: '0.92rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                  }}
                >
                  🟢 J'ai trouvé un objet (FOUND)
                </button>
              </div>
            </div>

            {/* Titre */}
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.4rem' }}>
                Titre de l'objet *
              </label>
              <input
                type="text"
                name="title"
                required
                placeholder="Ex : Sac à dos noir, Clés de voiture avec badge..."
                value={formData.title}
                onChange={handleChange}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '10px',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.9rem',
                  outline: 'none',
                }}
              />
            </div>

            {/* Catégorie & Couleur */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.4rem' }}>
                  Catégorie *
                </label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '10px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.9rem',
                    background: '#FFFFFF',
                    cursor: 'pointer',
                  }}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.4rem' }}>
                  Couleur principale *
                </label>
                <input
                  type="text"
                  name="color"
                  required
                  placeholder="Ex : NOIR, BLEU MARINE..."
                  value={formData.color}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '10px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.9rem',
                  }}
                />
              </div>
            </div>

            {/* Lieu & Date */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.4rem' }}>
                  Lieu (perte ou découverte) *
                </label>
                <input
                  type="text"
                  name="location"
                  required
                  placeholder="Ex : Bibliothèque, Cafétéria, Salle A2..."
                  value={formData.location}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '10px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.9rem',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.4rem' }}>
                  Date de l'événement *
                </label>
                <input
                  type="date"
                  name="date"
                  required
                  value={formData.date}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '10px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.9rem',
                  }}
                />
              </div>
            </div>

            {/* Description détaillée */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.4rem' }}>
                Description détaillée *
              </label>
              <textarea
                name="description"
                rows="4"
                required
                placeholder="Décrivez les signes particuliers (marques, rayures, contenu du sac, porte-clés...)"
                value={formData.description}
                onChange={handleChange}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '10px',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.9rem',
                  lineHeight: 1.5,
                  resize: 'vertical',
                }}
              />
            </div>

            {/* Photo de l'objet (optionnel) */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.45rem' }}>
                Photo de l&apos;objet (optionnel — aide la détection visuelle)
              </label>

              {!imagePreviewUrl ? (
                <label
                  htmlFor="item-photo-input"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.45rem',
                    padding: '1.35rem 1rem',
                    borderRadius: '12px',
                    border: '2px dashed #CBD5E1',
                    background: '#F8FAFC',
                    color: '#475569',
                    cursor: 'pointer',
                    textAlign: 'center',
                  }}
                >
                  <Upload size={22} color="#4F46E5" />
                  <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1E293B' }}>
                    Cliquez pour choisir une photo
                  </span>
                  <span style={{ fontSize: '0.76rem', color: '#64748B' }}>
                    JPG, PNG, WEBP ou GIF · Taille maximale 5 Mo
                  </span>
                  <input
                    id="item-photo-input"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleImageChange}
                    style={{ display: 'none' }}
                  />
                </label>
              ) : (
                <div
                  style={{
                    position: 'relative',
                    borderRadius: '14px',
                    overflow: 'hidden',
                    border: '1px solid #CBD5E1',
                    background: '#F8FAFC',
                  }}
                >
                  <img
                    src={imagePreviewUrl}
                    alt="Aperçu de l'objet"
                    style={{ width: '100%', maxHeight: '280px', objectFit: 'contain', display: 'block' }}
                  />
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.6rem 0.9rem',
                      background: '#FFFFFF',
                      borderTop: '1px solid #E2E8F0',
                      fontSize: '0.8rem',
                      color: '#475569',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}>
                      <ImageIcon size={15} color="#4F46E5" />
                      {selectedImage?.name}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <label
                        htmlFor="item-photo-replace"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          background: '#EEF2FF',
                          color: '#4338CA',
                          padding: '0.3rem 0.65rem',
                          borderRadius: '7px',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <Upload size={13} /> Remplacer
                        <input
                          id="item-photo-replace"
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          onChange={handleImageChange}
                          style={{ display: 'none' }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          border: 'none',
                          background: '#FFF1F2',
                          color: '#E11D48',
                          padding: '0.3rem 0.65rem',
                          borderRadius: '7px',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <X size={14} /> Retirer
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Astuce compte utilisateur */}
            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '0.85rem 1rem', fontSize: '0.8rem', color: '#475569', marginBottom: '1.5rem' }}>
              Annonce publiée en tant que <strong>Utilisateur #{userId}</strong>. Dès la publication, nous recherchons automatiquement des correspondances avec les annonces d&apos;autres utilisateurs.
            </div>

            {/* Bouton de Soumission */}
            <button
              type="submit"
              disabled={submitting}
              style={{
                width: '100%',
                padding: '0.85rem',
                borderRadius: '12px',
                border: 'none',
                background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '1rem',
                cursor: submitting ? 'wait' : 'pointer',
                boxShadow: '0 4px 14px rgba(79, 70, 229, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
              }}
            >
              {submitting ? (submitStatus || 'Publication en cours...') : (
                <>
                  <Send size={18} /> Publier l&apos;annonce
                </>
              )}
            </button>

          </form>
        </div>
      )}

    </div>
  );
};

export default CreateItemPage;
