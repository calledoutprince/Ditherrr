import React, { useState } from 'react';
import { Bookmark, Plus, Trash2 } from 'lucide-react';
import { LOOK_PRESETS } from '../data/presets';

export default function RightSidebar({
  activeLookId,
  thumbnails,
  favorites,
  onSelectPreset,
  onApplyCustomLook,
  onToggleFavoritePreset,
  onSaveCustomFavorite,
  onDeleteCustomFavorite,
}) {
  const [tab, setTab] = useState('looks');

  const favoritePresets = LOOK_PRESETS.filter((p) => favorites.presetIds.includes(p.id));

  return (
    <aside className="right-sidebar">
      <div className="presets-scroll studio-scroll">
        {tab === 'looks' ? (
          <div className="presets-grid">
            {LOOK_PRESETS.map((preset) => {
              const isActive = activeLookId === preset.id;
              const isFav = favorites.presetIds.includes(preset.id);
              const thumb = thumbnails[preset.id];
              return (
                <div
                  key={preset.id}
                  role="button"
                  tabIndex={0}
                  className={`preset-card ${isActive ? 'active' : ''}`}
                  onClick={() => onSelectPreset(preset)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectPreset(preset);
                    }
                  }}
                >
                  {thumb ? (
                    <img src={thumb} alt={preset.name} />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        background: `linear-gradient(135deg, ${preset.colors[0]}, ${preset.colors[2]}, ${preset.colors[4]})`,
                      }}
                    />
                  )}
                  <div className="preset-card-scrim" />
                  <span className="preset-card-label">{preset.name}</span>
                  <button
                    type="button"
                    aria-label={isFav ? `Unfavorite ${preset.name}` : `Favorite ${preset.name}`}
                    className={`preset-card-fav ${isFav ? 'visible' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavoritePreset(preset.id);
                    }}
                  >
                    <Bookmark size={12} fill={isFav ? 'currentColor' : 'none'} />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="presets-grid">
            <button
              type="button"
              className="save-look-card"
              onClick={onSaveCustomFavorite}
            >
              <Plus size={18} />
              <span>Save current</span>
            </button>

            {favorites.customLooks.map((custom) => {
              const isActive = activeLookId === custom.id;
              return (
                <div
                  key={custom.id}
                  role="button"
                  tabIndex={0}
                  className={`preset-card ${isActive ? 'active' : ''}`}
                  onClick={() => onApplyCustomLook(custom)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onApplyCustomLook(custom);
                    }
                  }}
                >
                  {custom.thumbnail ? (
                    <img src={custom.thumbnail} alt={custom.name} />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        background: `linear-gradient(135deg, ${custom.state.colors[0]}, ${custom.state.colors[2]})`,
                      }}
                    />
                  )}
                  <div className="preset-card-scrim" />
                  <span className="preset-card-label">{custom.name}</span>
                  <button
                    type="button"
                    aria-label={`Delete ${custom.name}`}
                    className="preset-card-fav"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteCustomFavorite(custom.id);
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              );
            })}

            {favoritePresets.map((preset) => {
              const isActive = activeLookId === preset.id;
              const thumb = thumbnails[preset.id];
              return (
                <div
                  key={preset.id}
                  role="button"
                  tabIndex={0}
                  className={`preset-card ${isActive ? 'active' : ''}`}
                  onClick={() => onSelectPreset(preset)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectPreset(preset);
                    }
                  }}
                >
                  {thumb ? (
                    <img src={thumb} alt={preset.name} />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        background: `linear-gradient(135deg, ${preset.colors[0]}, ${preset.colors[2]})`,
                      }}
                    />
                  )}
                  <div className="preset-card-scrim" />
                  <span className="preset-card-label">{preset.name}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${preset.name} from favorites`}
                    className="preset-card-fav visible"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavoritePreset(preset.id);
                    }}
                  >
                    <Bookmark size={12} fill="currentColor" />
                  </button>
                </div>
              );
            })}

            {favoritePresets.length === 0 && favorites.customLooks.length === 0 && (
              <div className="favorites-empty">
                Bookmark any look or click &ldquo;Save current&rdquo; to build your library.
              </div>
            )}
          </div>
        )}
      </div>

      <div className="right-sidebar-footer">
        <div className="sidebar-tabs">
          <button
            type="button"
            className={`sidebar-tab-btn ${tab === 'looks' ? 'active' : ''}`}
            onClick={() => setTab('looks')}
          >
            Looks
          </button>
          <button
            type="button"
            className={`sidebar-tab-btn ${tab === 'favorites' ? 'active' : ''}`}
            onClick={() => setTab('favorites')}
          >
            Favorites
          </button>
        </div>
      </div>
    </aside>
  );
}
