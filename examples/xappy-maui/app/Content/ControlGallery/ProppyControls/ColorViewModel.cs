using System;
using System.ComponentModel;
using System.Runtime.CompilerServices;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;

namespace Xappy.Content.ControlGallery.ProppyControls
{


    public class ColorViewModel : BaseViewModel
    {
        private Microsoft.Maui.Graphics.Converters.ColorTypeConverter _converter;

        public ColorViewModel()
        {

            _converter = new Microsoft.Maui.Graphics.Converters.ColorTypeConverter();
        }

        private string _name;
        public string Name
        {
            get
            {
                return _name;
            }
            set
            {
                _name = value;
            }
        }

        public string ImageUrl
        {
            get
            {
                var v = string.Format("http://placehold.it/50x50/{0}", getColorHex(_name));
                //System.Diagnostics.Debug.WriteLine(v);
                return v;
            }
        }

        public string HexColor
        {
            get
            {
                var color = (Color)_converter.ConvertFromInvariantString(_name);
                return $"#{color.ToArgbHex(true)}";
            }
        }

        string getColorHex(string colorName)
        {
            return HexColor.Replace("#", "");
        }
    }
}
