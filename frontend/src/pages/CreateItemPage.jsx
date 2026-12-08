/**
 * CreateItemPage.jsx — Smart Lost & Found
 * Formulaire de déclaration d'un objet perdu (LOST) ou trouvé (FOUND).
 */

import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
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

const inputStyle = {
  width: '100%',
  padding: '0.65rem 0.85rem',
  borderRadius: '10px',
  border: '1px solid var(--slf-border-strong)',
  background: 'var(--slf-input-bg)',
  color: 'var(--slf-text)',
  fontSize: '0.9rem',
  outline: 'none',
};

const labelStyle = {
  display: 'block',
  fontSize: '0.85rem',
  fontWeight: 700,
  color: 'var(--slf-text-secondary)',
  marginBottom: '0.4rem',
};

const CreateItemPage = ({ userId }) => {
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
      <Link
        to="/"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          color: 'var(--slf-text-muted)',
          textDecoration: 'none',
          fontSize: '0.88rem',
          fontWeight: 600,
          marginBottom: '1.5rem',
        }}
      >
        <ArrowLeft size={16} /> Retour au fil d&apos;annonces
      </Link>

      {successItem ? (
        <div style={{ background: 'var(--slf-surface)', border: '1px solid var(--slf-found-border)', borderRadius: '20px', padding: '2.25rem', textAlign: 'center', boxShadow: 'var(--slf-shadow-md)' }}>
          <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'var(--slf-found-bg)', color: 'var(--slf-found-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
            <CheckCircle2 size={32} />
          </div>

          <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--slf-text)', marginBottom: '0.5rem' }}>
            Annonce publiée avec succès !
          </h2>

          <p style={{ color: 'var(--slf-text-body)', fontSize: '0.95rem', maxWidth: '480px', margin: '0 auto 1.5rem' }}>
            Votre annonce <strong>« {successItem.title} »</strong> (#{successItem.id}) est maintenant visible dans le fil et notre moteur recherche automatiquement d&apos;éventuelles correspondances.
          </p>

          {resolveItemImageUrl(successItem.image_url) && (
            <div style={{ maxWidth: '320px', margin: '0 auto 1.5rem', borderRadius: '14px', overflow: 'hidden', border: '1px solid var(--slf-border)', background: 'var(--slf-surface-muted)' }}>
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
                border: '1px solid var(--slf-border-strong)',
                background: 'var(--slf-surface)',
                color: 'var(--slf-text-secondary)',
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
                border: '1px solid var(--slf-accent-border)',
                background: 'var(--slf-accent-bg)',
                color: 'var(--slf-accent-strong)',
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
        <div style={{ background: 'var(--slf-surface)', border: '1px solid var(--slf-border)', borderRadius: '20px', padding: '2.25rem', boxShadow: 'var(--slf-shadow-md)' }}>
          <div style={{ marginBottom: '1.75rem' }}>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--slf-text)', letterSpacing: '-0.02em' }}>
              Déclarer un Objet
            </h1>
            <p style={{ color: 'var(--slf-text-muted)', fontSize: '0.9rem', marginTop: '0.35rem' }}>
              Remplissez les détails ci-dessous pour lancer la détection automatique de correspondances.
            </p>
          </div>

          {error && (
            <div style={{ background: 'var(--slf-lost-bg)', border: '1px solid var(--slf-lost-border)', borderRadius: '12px', padding: '0.85rem 1rem', color: 'var(--slf-lost-heading)', fontSize: '0.88rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ ...labelStyle, marginBottom: '0.5rem' }}>
                Que souhaitez-vous déclarer ?
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, type: 'LOST' }))}
                  style={{
                    padding: '0.9rem',
                    borderRadius: '12px',
                    border: formData.type === 'LOST' ? '2px solid #E11D48' : '1px solid var(--slf-border-strong)',
                    background: formData.type === 'LOST' ? 'var(--slf-lost-bg)' : 'var(--slf-surface)',
                    color: formData.type === 'LOST' ? 'var(--slf-lost-text)' : 'var(--slf-text-muted)',
                    fontWeight: 800,
                    fontSize: '0.92rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                  }}
                >
                  🔴 J&apos;ai perdu un objet (LOST)
                </button>

                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, type: 'FOUND' }))}
                  style={{
                    padding: '0.9rem',
                    borderRadius: '12px',
                    border: formData.type === 'FOUND' ? '2px solid #059669' : '1px solid var(--slf-border-strong)',
                    background: formData.type === 'FOUND' ? 'var(--slf-found-bg)' : 'var(--slf-surface)',
                    color: formData.type === 'FOUND' ? 'var(--slf-found-text)' : 'var(--slf-text-muted)',
                    fontWeight: 800,
                    fontSize: '0.92rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                  }}
                >
                  🟢 J&apos;ai trouvé un objet (FOUND)
                </button>
              </div>
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <label style={labelStyle}>Titre de l&apos;objet *</label>
              <input
                type="text"
                name="title"
                required
                placeholder="Ex : Sac à dos noir, Clés de voiture avec badge..."
                value={formData.title}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <label style={labelStyle}>Catégorie *</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  style={{ ...inputStyle, cursor: 'pointer' }}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={labelStyle}>Couleur principale *</label>
                <input
                  type="text"
                  name="color"
                  required
                  placeholder="Ex : NOIR, BLEU MARINE..."
                  value={formData.color}
                  onChange={handleChange}
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <label style={labelStyle}>Lieu (perte ou découverte) *</label>
                <input
                  type="text"
                  name="location"
                  required
                  placeholder="Ex : Bibliothèque, Cafétéria, Salle A2..."
                  value={formData.location}
                  onChange={handleChange}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Date de l&apos;événement *</label>
                <input
                  type="date"
                  name="date"
                  required
                  value={formData.date}
                  onChange={handleChange}
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={labelStyle}>Description détaillée *</label>
              <textarea
                name="description"
                rows="4"
                required
                placeholder="Décrivez les signes particuliers (marques, rayures, contenu du sac, porte-clés...)"
                value={formData.description}
                onChange={handleChange}
                style={{ ...inputStyle, lineHeight: 1.5, resize: 'vertical' }}
              />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ ...labelStyle, marginBottom: '0.45rem' }}>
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
                    border: '2px dashed var(--slf-border-strong)',
                    background: 'var(--slf-surface-muted)',
                    color: 'var(--slf-text-body)',
                    cursor: 'pointer',
                    textAlign: 'center',
                  }}
                >
                  <Upload size={22} color="var(--slf-accent)" />
                  <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--slf-text)' }}>
                    Cliquez pour choisir une photo
                  </span>
                  <span style={{ fontSize: '0.76rem', color: 'var(--slf-text-muted)' }}>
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
                    border: '1px solid var(--slf-border-strong)',
                    background: 'var(--slf-surface-muted)',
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
                      background: 'var(--slf-surface)',
                      borderTop: '1px solid var(--slf-border)',
                      fontSize: '0.8rem',
                      color: 'var(--slf-text-body)',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}>
                      <ImageIcon size={15} color="var(--slf-accent)" />
                      {selectedImage?.name}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <label
                        htmlFor="item-photo-replace"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          background: 'var(--slf-accent-bg)',
                          color: 'var(--slf-accent-strong)',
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
                          border: '1px solid var(--slf-lost-border)',
                          background: 'var(--slf-lost-bg)',
                          color: 'var(--slf-lost-text)',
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

            <div style={{ background: 'var(--slf-surface-muted)', border: '1px solid var(--slf-border)', borderRadius: '12px', padding: '0.85rem 1rem', fontSize: '0.8rem', color: 'var(--slf-text-body)', marginBottom: '1.5rem' }}>
              Annonce publiée en tant que <strong style={{ color: 'var(--slf-text)' }}>Utilisateur #{userId}</strong>. Dès la publication, nous recherchons automatiquement des correspondances avec les annonces d&apos;autres utilisateurs.
            </div>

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
